/**
 * 沙盒进程启动器（主进程侧协调）。
 *
 * 接线拓扑：
 *   主进程 fork 沙盒进程，创建 MessageChannelMain：
 *   - port1 → 发送给 worker 进程（attachDynamicAsRuntimeHost，真实 Page 侧）
 *   - port2 → 发送给沙盒进程（RPC 客户端页面代理）
 * 主进程本身不经手任何页面调用数据，仅做端口路由与生命周期管理。
 */
import { utilityProcess, MessageChannelMain, MessagePortMain, UtilityProcess } from 'electron';
import path from 'path';
import { Logger } from '../../logger';
import type { DynamicAsManifest } from '@ocs-desktop/common';

const logger = Logger('das-sandbox');

export interface SandboxLaunchOptions {
	manifest: DynamicAsManifest;
	code: string;
	configs: Record<string, unknown>;
	/**
	 * worker 进程的 RPC 端口接收器：
	 * 主进程把 port1 经此回调转发给持有真实 Page 的 worker 进程
	 * （worker 侧 attachDynamicAsRuntimeHost 挂载权限检查点）。
	 */
	deliverHostPort: (port: MessagePortMain) => void;
	/** 运行超时（默认 5 分钟），超时强杀沙盒进程 */
	timeoutMs?: number;
	/** 动态自动化脚本日志回调（sandbox-log 消息转发） */
	onLog?: (level: 'log' | 'warn' | 'error', text: string) => void;
}

export interface SandboxRunResult {
	ok: boolean;
	error?: string;
}

export interface SandboxRunHandle {
	/** 执行结果（结束/超时/被停止时结算） */
	result: Promise<SandboxRunResult>;
	/** 中途停止（调用方主动取消）：强杀沙盒进程，result 以取消原因结算 */
	kill(reason?: string): void;
}

/**
 * 启动一次性沙盒执行：fork → 传参 → 等待结果 → 进程回收。
 * 超时/异常退出均判定为失败并强杀残留进程。
 */
export function launchDynamicAsSandbox(opts: SandboxLaunchOptions): SandboxRunHandle {
	const timeoutMs = opts.timeoutMs ?? 5 * 60 * 1000;

	let child: UtilityProcess | undefined;
	let finishFn: ((result: SandboxRunResult) => void) | undefined;

	const result = new Promise<SandboxRunResult>((resolve) => {
		const entry = path.join(__dirname, 'sandbox-entry.js');
		child = utilityProcess.fork(entry, [], {
			stdio: ['ignore', 'pipe', 'pipe']
		});
		logger.info('沙盒进程已 fork', { id: opts.manifest.id, entry });

		// 沙盒自身 stdout/stderr 必须读取转发（pipe 后不读 = 崩溃静默丢失的日志盲区），
		// 转发 logger + onLog 消费方（stderr 按 warn 级呈现）
		child.stdout?.on('data', (data) => {
			const text = String(data).trim();
			if (!text) return;
			logger.info(`[das:${opts.manifest.id}:stdout]`, text);
			opts.onLog?.('log', `[das:stdout] ${text}`);
		});
		child.stderr?.on('data', (data) => {
			const text = String(data).trim();
			if (!text) return;
			logger.warn(`[das:${opts.manifest.id}:stderr]`, text);
			opts.onLog?.('warn', `[das:stderr] ${text}`);
		});
		child.once('spawn', () => {
			logger.info('沙盒进程已 spawn', { id: opts.manifest.id, pid: child?.pid });
			opts.onLog?.('log', '[das] 沙盒进程已启动（spawn）');
		});

		let settled = false;
		const finish = (result: SandboxRunResult) => {
			if (settled) return;
			settled = true;
			clearTimeout(watchdog);
			try {
				child?.kill();
			} catch {}
			resolve(result);
		};
		finishFn = finish;

		const watchdog = setTimeout(() => {
			logger.warn(`沙盒执行超时，强杀进程: ${opts.manifest.id}`);
			finish({ ok: false, error: `动态自动化脚本执行超时（${timeoutMs}ms）` });
		}, timeoutMs);

		child.on('message', (msg: { type?: string; ok?: boolean; error?: string; level?: string; args?: unknown[] }) => {
			if (msg?.type === 'sandbox-result') {
				logger.info('沙盒结果回传', { id: opts.manifest.id, ok: !!msg.ok, error: msg.error });
				opts.onLog?.(
					'log',
					`[das] 沙盒结果已回传（ok=${String(!!msg.ok)}${msg.error ? '，error=' + msg.error : ''}）`
				);
				finish({ ok: !!msg.ok, error: msg.error });
			} else if (msg?.type === 'sandbox-log') {
				const text = (msg.args || []).join(' ');
				logger.info(`[das:${opts.manifest.id}]`, text);
				opts.onLog?.((msg.level as 'log' | 'warn' | 'error') || 'log', `[${opts.manifest.id}] ${text}`);
			}
		});
		child.on('exit', (code) => {
			logger.info('沙盒进程退出', { id: opts.manifest.id, code, settled });
			if (!settled) {
				opts.onLog?.('error', `[das] 沙盒进程异常退出（code=${code}）`);
				finish({ ok: false, error: `沙盒进程异常退出（code=${code}）` });
			}
		});

		// 创建 RPC 通道：port1 → worker（Host 权限检查点），port2 → 沙盒（Client 代理）。
		// Electron utilityProcess 的转移端口经接收端消息事件 e.ports 送达，
		// 不可嵌入消息体（MessagePortMain 无法 structured clone，会报 "could not be cloned"）
		const { port1, port2 } = new MessageChannelMain();
		logger.info('RPC 通道已创建，Host 端口转发 worker', { id: opts.manifest.id });
		opts.deliverHostPort(port1);
		child.postMessage({ manifest: opts.manifest, code: opts.code, configs: opts.configs }, [port2]);
		logger.info('初始化参数与 RPC 端口已发送沙盒', { id: opts.manifest.id });
	});

	return {
		result,
		kill: (reason) => finishFn?.({ ok: false, error: reason || '已被手动停止' })
	};
}
