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
import fs from 'fs';
import { Logger } from '../../logger';
import { getCurrentWebContents } from '../../utils';
import { sendToRenderer } from '../../ipc/events';
import { getBuiltinChromeRuntimePath } from '@ocs-desktop/common/node';
import { launchDynamicAsSandbox, type SandboxRunHandle } from './launcher';
import { loadInstalledDynamicAs } from './installer';
import {
	scriptWorkerSend,
	scriptWorkerSendWithTransfer,
	scriptWorkerLaunch,
	registerWorkerMessageInterceptor,
	onWorkerExit
} from '../../ipc/worker.host';

const logger = Logger('das-runner');

/** 独立运行（run-at=standalone）专用 worker uid（与业务浏览器 uid 命名空间隔离） */
const STANDALONE_UID = 'das-standalone';

interface ActiveRun {
	uid: string;
	dasId: string;
	handle: SandboxRunHandle;
	/** 独立运行（卡片手动触发）的结果回调；业务运行走 scriptWorkerSend dasRunResult */
	onResult?: (result: { ok: boolean; error?: string }) => void;
}

/** runId → 运行句柄 */
const activeRuns = new Map<string, ActiveRun>();

/** 沙盒日志/结果 → 渲染层对应浏览器的控制台（复用 script-worker 频道） */
function pushLog(uid: string, kind: 'stdout' | 'stderr', text: string): void {
	sendToRenderer(getCurrentWebContents(), 'script-worker', { uid, kind, chunk: text + '\n' });
}

/** 独立运行日志 → 渲染层卡片（das-standalone-log 事件；standalone worker 无业务 Process 订阅，不复用 script-worker） */
function pushStandaloneLog(dasId: string, level: 'log' | 'warn' | 'error', text: string): void {
	sendToRenderer(getCurrentWebContents(), 'das-standalone-log', dasId, level, text);
}

/** 结算运行：强杀沙盒（幂等）并回传结果（业务运行 → worker dasRunResult；独立运行 → onResult 回调） */
function finish(runId: string, result: { ok: boolean; error?: string }): void {
	const run = activeRuns.get(runId);
	if (!run) return;
	activeRuns.delete(runId);
	// handle.result 结算路径也会触发本函数（见 runDynamicAs 内 then），activeRuns 删除即天然去重
	scriptWorkerSend(run.uid, { event: 'dasRunResult', args: [runId, result] });
	run.onResult?.(result);
}

/** worker 请求运行 DAS（worker.host 拦截 'das-run' 消息调用）；独立运行由 runDynamicAsStandalone 直接调用 */
export function runDynamicAs(
	uid: string,
	dasId: string,
	configs: Record<string, unknown>,
	runId: string,
	opts?: {
		standaloneExecutablePath?: string;
		onResult?: (result: { ok: boolean; error?: string }) => void;
		/** 独立运行时同步 XTerm 日志的浏览器 uid（卡片所属浏览器；该浏览器未启动时 XTerm 无进程接收，仅 DevTools 可见） */
		logUid?: string;
	}
): void {
	if (activeRuns.has(runId)) {
		logger.warn('重复 runId，忽略', { runId });
		return;
	}

	const standalone = !!opts?.standaloneExecutablePath;
	// 日志双通道：业务运行 = XTerm（script-worker uid）+ DevTools（das-standalone-log 事件）；
	// 独立运行 = DevTools（das-standalone-log）+ XTerm（script-worker logUid，若该浏览器已启动）
	const log = (kind: 'stdout' | 'stderr', text: string) => {
		if (standalone) {
			pushStandaloneLog(dasId, kind === 'stderr' ? 'error' : 'log', text);
			if (opts?.logUid) {
				pushLog(opts.logUid, kind, text);
			}
		} else {
			pushLog(uid, kind, text);
			pushStandaloneLog(dasId, kind === 'stderr' ? 'error' : 'log', text);
		}
	};

	let loaded: ReturnType<typeof loadInstalledDynamicAs>;
	try {
		loaded = loadInstalledDynamicAs(dasId);
	} catch (e) {
		const error = e instanceof Error ? e.message : String(e);
		logger.warn('DAS 加载失败', { uid, dasId, error });
		log('stderr', `[das:${dasId}] 加载失败：${error}`);
		scriptWorkerSend(uid, { event: 'dasRunResult', args: [runId, { ok: false, error }] });
		opts?.onResult?.({ ok: false, error });
		return;
	}

	const { manifest, code } = loaded;
	logger.info('DAS 启动', { uid, dasId, runId, standalone });
	log('stdout', `[das:${dasId}] 开始运行第三方程序「${manifest.name}」（v${manifest.version}）`);

	const handle = launchDynamicAsSandbox({
		manifest,
		code,
		configs,
		timeoutMs: 5 * 60 * 1000,
		onLog: (level, text) => {
			log(level === 'error' ? 'stderr' : 'stdout', text);
		},
		deliverHostPort: (port) => {
			// 端口仅经 transfer 传递（worker 侧 parent-channel 归一 e.ports → message.port，entry 注入首参）
			scriptWorkerSendWithTransfer(
				uid,
				{
					event: 'dasAttach',
					args: [
						manifest,
						runId,
						opts?.standaloneExecutablePath
							? { standalone: true, executablePath: opts.standaloneExecutablePath }
							: undefined
					]
				},
				[port]
			);
		}
	});
	activeRuns.set(runId, { uid, dasId, handle, onResult: opts?.onResult });

	handle.result
		.then((res) => {
			logger.info('DAS 运行结束', { uid, dasId, ok: res.ok, error: res.error });
			log(
				res.ok ? 'stdout' : 'stderr',
				`[das:${dasId}] ${res.ok ? '运行完成 ✓' : '运行失败：' + (res.error || '未知错误')}`
			);
			finish(runId, res);
		})
		.catch(() => {});
}

/** 独立运行（run-at=standalone）：卡片手动触发，standalone worker 懒启动独立浏览器执行 */
let standaloneWorkerLaunched = false;
let standaloneSeq = 0;

async function ensureStandaloneWorker(): Promise<void> {
	if (standaloneWorkerLaunched) return;
	await scriptWorkerLaunch(STANDALONE_UID);
	standaloneWorkerLaunched = true;
}

export async function runDynamicAsStandalone(
	dasId: string,
	configs: Record<string, unknown>,
	logUid?: string
): Promise<{ ok: boolean; error?: string }> {
	// 浏览器可执行路径主进程解析 + 预检（坑 5 通则：worker 内不调 electron 依赖函数）
	const executablePath = getBuiltinChromeRuntimePath();
	if (!fs.existsSync(executablePath)) {
		return { ok: false, error: `内置浏览器不存在，请先在「设置 → 资源」中安装/修复内置浏览器：${executablePath}` };
	}
	await ensureStandaloneWorker();
	const runId = `standalone-${dasId}#${++standaloneSeq}`;
	return new Promise((resolve) => {
		runDynamicAs(STANDALONE_UID, dasId, configs, runId, {
			standaloneExecutablePath: executablePath,
			onResult: resolve,
			logUid
		});
	});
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

/** 按 dasId 强杀全部运行中的沙盒（卸载时调用，防止卸载后残留进程继续操作浏览器） */
export function killDynamicAsById(dasId: string): void {
	for (const [runId, run] of [...activeRuns]) {
		if (run.dasId === dasId) {
			logger.info('卸载强杀 DAS 沙盒', { dasId, runId, uid: run.uid });
			run.handle.kill('程序已卸载');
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
onWorkerExit((uid) => {
	killDynamicAsForUid(uid);
	// standalone worker 退出后允许下次手动运行时重新拉起
	if (uid === STANDALONE_UID) standaloneWorkerLaunched = false;
});
