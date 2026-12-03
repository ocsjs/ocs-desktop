/**
 * 沙盒进程入口（utilityProcess fork 的子进程侧）。
 *
 * 启动流程（由主进程 launcher 协调）：
 * 1. 主进程 fork 本文件，postMessage 发送 { manifest, code, configs } 并 transfer RPC 端口
 * 2. 本进程经端口创建 RPC 客户端（页面代理），在 vm realm 执行脚本
 * 3. 结果/错误经 parentPort 回传主进程
 *
 * 本进程无任何 electron 能力（utilityProcess 天然约束），
 * 与 Playwright 会话的唯一通道是受权限门控的 RPC 端口。
 */
import { executeDynamicAsInVm } from './sandbox-vm';
import { createDynamicAsRuntimeClient } from './runtime-client';
import { transportFromNodePort } from './rpc';
import type { DynamicAsManifest } from '@ocs-desktop/common';

interface SandboxInitMessage {
	manifest: DynamicAsManifest;
	code: string;
	configs: Record<string, unknown>;
	port: unknown;
}

declare const process: typeof import('process') & {
	parentPort: {
		on(event: string, listener: (e: { data: unknown }) => void): void;
		postMessage(message: unknown): void;
	};
};

function reply(ok: boolean, error?: string): void {
	process.parentPort.postMessage({ type: 'sandbox-result', ok, error });
}

/** 沙盒日志统一出口（经 parentPort → 主进程 launcher → onLog 消费方） */
function log(level: 'log' | 'warn' | 'error', ...args: unknown[]): void {
	process.parentPort.postMessage({ type: 'sandbox-log', level, args: args.map(String) });
}

process.parentPort.on('message', async (event: { data: unknown; ports?: unknown[] }) => {
	const init = event?.data as SandboxInitMessage;
	// Electron utilityProcess 的转移端口经消息事件 e.ports 送达（不在 data 中）
	const port = init?.port ?? event?.ports?.[0];
	log(
		'log',
		'[das] 沙盒已收到初始化参数',
		`manifest=${init?.manifest?.id ?? '缺失'}`,
		`port=${port ? '已送达' : '缺失'}`
	);
	if (!init || !init.manifest || typeof init.code !== 'string' || !port) {
		log('error', '[das] 沙盒初始化参数非法，终止运行');
		reply(false, '沙盒初始化参数非法');
		return;
	}

	const transport = transportFromNodePort(port as never);
	// RPC 链路日志并入沙盒日志通道：可精确区分「调用未发出 / Host 未应答 / 响应未回传」
	const client = createDynamicAsRuntimeClient(transport, undefined, (text) => log('log', '[rpc]', text));
	log('log', '[das] 沙盒 RPC 客户端已就绪');

	try {
		log('log', '[das] VM 执行开始');
		await executeDynamicAsInVm({
			code: init.code,
			dasId: init.manifest.id,
			page: client.page,
			context: client.context,
			configs: init.configs || {},
			onLog: (level, args) => log(level, ...args)
		});
		log('log', '[das] VM 执行完成');
		reply(true);
	} catch (e) {
		log('error', '[das] VM 执行失败：', e instanceof Error ? e.message : String(e));
		reply(false, e instanceof Error ? e.message : String(e));
	} finally {
		client.dispose();
		transport.close();
		// postMessage 为异步：立即 exit 会丢弃在途的 sandbox-result，
		// 主进程只看到 exit(code=0) 且 settled=false → 正常完成被误判为「沙盒进程异常退出（code=0）」。
		// 延迟 100ms 退出确保结果送达（与 worker close 的 browser-closed 延迟退出同理）；
		// 定时退出不受脚本内悬挂定时器影响，仍保证进程必然回收。
		setTimeout(() => process.exit(0), 100);
	}
});
