/**
 * 动态自动化脚本（DAS）运行编排（主进程）。
 *
 * 拓扑（复用 P2 底座）：
 *   worker 执行自动化程序时遇到 DAS 条目 → 经 parentPort 发 'das-run' 请求（uid + dasId + configs + runId）
 *   → 主进程从安装目录加载代码（不信任配置副本）→ launchDynamicAsSandbox fork 沙盒
 *   → port1 经 'dasAttach'（transfer）交给 worker 挂载权限检查点（复用已启动的业务浏览器页面）
 *   → port2 交给沙盒执行 run() → 结果经 'dasRunResult' 回传 worker 结算。
 *
 * 日志复用 'script-worker' 频道（uid = 浏览器 uid）：渲染层 Process/XTerm 已有订阅，
 * 沙盒日志直接出现在对应浏览器的控制台中，无需新增事件通道。
 *
 * 生命周期：worker 退出 / 应用退出时强杀其名下全部沙盒，防孤儿进程。
 */
import { app } from 'electron';
import { Logger } from '../../logger';
import { getCurrentWebContents } from '../../utils';
import { sendToRenderer } from '../../ipc/events';
import { launchDynamicAsSandbox, type SandboxRunHandle } from './launcher';
import { loadInstalledDynamicAs } from './installer';
import {
	scriptWorkerSend,
	scriptWorkerSendWithTransfer,
	registerWorkerMessageInterceptor,
	onWorkerExit
} from '../../ipc/worker.host';

const logger = Logger('das-runner');

interface ActiveRun {
	uid: string;
	dasId: string;
	handle: SandboxRunHandle;
}

/** runId → 运行句柄 */
const activeRuns = new Map<string, ActiveRun>();

/** 沙盒日志/结果 → 渲染层对应浏览器的控制台（复用 script-worker 频道） */
function pushLog(uid: string, kind: 'stdout' | 'stderr', text: string): void {
	sendToRenderer(getCurrentWebContents(), 'script-worker', { uid, kind, chunk: text + '\n' });
}

/** 结算运行：强杀沙盒（幂等）并回传结果给 worker（worker 侧 await 对应 Promise 解除） */
function finish(runId: string, result: { ok: boolean; error?: string }): void {
	const run = activeRuns.get(runId);
	if (!run) return;
	activeRuns.delete(runId);
	// handle.result 结算路径也会触发本函数（见 runDynamicAs 内 then），activeRuns 删除即天然去重
	scriptWorkerSend(run.uid, { event: 'dasRunResult', args: [runId, result] });
}

/** worker 请求运行 DAS（worker.host 拦截 'das-run' 消息调用） */
export function runDynamicAs(uid: string, dasId: string, configs: Record<string, unknown>, runId: string): void {
	if (activeRuns.has(runId)) {
		logger.warn('重复 runId，忽略', { runId });
		return;
	}

	let loaded: ReturnType<typeof loadInstalledDynamicAs>;
	try {
		loaded = loadInstalledDynamicAs(dasId);
	} catch (e) {
		const error = e instanceof Error ? e.message : String(e);
		logger.warn('DAS 加载失败', { uid, dasId, error });
		pushLog(uid, 'stderr', `[das:${dasId}] 加载失败：${error}`);
		scriptWorkerSend(uid, { event: 'dasRunResult', args: [runId, { ok: false, error }] });
		return;
	}

	const { manifest, code } = loaded;
	logger.info('DAS 启动', { uid, dasId, runId });
	pushLog(uid, 'stdout', `[das:${dasId}] 开始运行第三方程序「${manifest.name}」（v${manifest.version}）`);

	const handle = launchDynamicAsSandbox({
		manifest,
		code,
		configs,
		timeoutMs: 5 * 60 * 1000,
		onLog: (level, text) => {
			pushLog(uid, level === 'log' ? 'stdout' : level === 'warn' ? 'stdout' : 'stderr', text);
		},
		deliverHostPort: (port) => {
			// 端口仅经 transfer 传递（worker 侧 parent-channel 归一 e.ports → message.port，entry 注入首参）
			scriptWorkerSendWithTransfer(uid, { event: 'dasAttach', args: [manifest, runId] }, [port]);
		}
	});
	activeRuns.set(runId, { uid, dasId, handle });

	handle.result
		.then((res) => {
			logger.info('DAS 运行结束', { uid, dasId, ok: res.ok, error: res.error });
			pushLog(
				uid,
				res.ok ? 'stdout' : 'stderr',
				`[das:${dasId}] ${res.ok ? '运行完成 ✓' : '运行失败：' + (res.error || '未知错误')}`
			);
			finish(runId, res);
		})
		.catch(() => {});
}

/** worker 挂载 Host 失败（如浏览器未就绪）：快速失败结算，避免沙盒 RPC 空等到超时 */
export function notifyDynamicAsAttachError(runId: string, error: string): void {
	const run = activeRuns.get(runId);
	if (!run) return;
	logger.warn('DAS Host 挂载失败', { runId, error });
	pushLog(run.uid, 'stderr', `[das:${run.dasId}] Host 挂载失败：${error}`);
	run.handle.kill('Host 挂载失败：' + error);
	// kill 会结算 handle.result → runDynamicAs 内 then 统一 finish
}

/** 回收指定浏览器（worker）名下全部 DAS 沙盒（worker 退出时调用） */
export function killDynamicAsForUid(uid: string): void {
	for (const [runId, run] of [...activeRuns]) {
		if (run.uid === uid) {
			logger.info('worker 退出，强杀其 DAS 沙盒', { uid, runId, dasId: run.dasId });
			run.handle.kill('浏览器已关闭');
			activeRuns.delete(runId);
		}
	}
}

/** 应用退出前回收全部 DAS 沙盒 */
app.on('before-quit', () => {
	for (const [runId, run] of [...activeRuns]) {
		run.handle.kill('应用退出');
		activeRuns.delete(runId);
	}
});

// 注册到 worker 消息/退出钩子（本模块由 methods.ts 引入即完成接线）
registerWorkerMessageInterceptor((uid, msg) => {
	if (msg?.event === 'das-run') {
		const [dasId, configs, runId] = msg.args || [];
		runDynamicAs(uid, String(dasId), configs || {}, String(runId));
		return true;
	}
	if (msg?.event === 'das-attach-error') {
		notifyDynamicAsAttachError(String(msg.args?.[0]), String(msg.args?.[1]));
		return true;
	}
	return false;
});
onWorkerExit((uid) => killDynamicAsForUid(uid));
