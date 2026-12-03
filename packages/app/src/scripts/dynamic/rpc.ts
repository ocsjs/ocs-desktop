/**
 * 动态自动化脚本（DAS）沙盒 RPC 协议与传输抽象。
 *
 * 核心规则：跨边界只传 JSON 可序列化值（ElementHandle 等活体对象在协议层天然无法穿越）。
 * 传输层最小化抽象（RpcTransport），适配：
 * - Node worker_threads MessagePort（vitest / 沙盒进程 / worker 进程，事件 'message' 单数形）
 * - Electron MessagePortMain（主进程接线，事件 'messages' 复数形）
 */

export interface RpcCall {
	id: string;
	method: string;
	args: unknown[];
}

export type RpcResult = { id: string; ok: true; result: unknown } | { id: string; ok: false; error: string };

export interface RpcTransport {
	send(message: RpcCall | RpcResult): void;
	/** 返回取消订阅函数 */
	onMessage(handler: (message: RpcCall | RpcResult) => void): () => void;
	close(): void;
}

/** 类 MessagePort 对象的最小结构（Node/Electron 双兼容的结构类型） */
interface PortLike {
	postMessage(message: unknown): void;
	on(event: string, listener: (data: unknown) => void): unknown;
	off?(event: string, listener: (data: unknown) => void): unknown;
	removeListener?(event: string, listener: (data: unknown) => void): unknown;
	close?(): void;
	/** Electron MessagePortMain 必须显式 start 才派发消息事件（Node 端口无此方法） */
	start?(): void;
}

/**
 * 端口适配：事件名按运行环境给定
 * （Node worker_threads MessagePort = 'message' 单数形；Electron MessagePortMain = 'messages' 复数形）。
 * 两端均先 start()（Electron 端口挂监听不会自动启动，不启动则响应永不送达）。
 *
 * 消息解包（已实锤的坑）：Electron utilityProcess 子进程内接收的**转移端口**，
 * 其 'message' 事件派发的是 MessageEvent 形态 `{ data, ports }`（与 parentPort 一致），
 * 而非 Node worker_threads 的原始负载。不解包则 Host 端 `call.id` 为 undefined
 * 被静默丢弃（永不回复），Client 端也无法配对响应 —— 表现为 RPC 调用永远挂起。
 * RPC 协议消息（{id,method,args} / {id,ok,result}）天然不含 data+ports 组合，判定安全。
 */
export function transportFromPort(port: PortLike, eventName: string): RpcTransport {
	return {
		send: (message) => port.postMessage(message),
		onMessage: (handler) => {
			const listener = (raw: unknown) => {
				const wrapped = raw as { data?: unknown; ports?: unknown } | null;
				const message =
					wrapped && typeof wrapped === 'object' && 'data' in wrapped && Array.isArray(wrapped.ports)
						? (wrapped.data as RpcCall | RpcResult)
						: (raw as RpcCall | RpcResult);
				handler(message);
			};
			port.on(eventName, listener);
			port.start?.();
			return () => {
				if (port.off) port.off(eventName, listener);
				else if (port.removeListener) port.removeListener(eventName, listener);
			};
		},
		close: () => port.close?.()
	};
}

/** Node worker_threads MessagePort 适配（事件 'message' 单数形） */
export function transportFromNodePort(port: PortLike): RpcTransport {
	return transportFromPort(port, 'message');
}

/** Electron MessagePortMain 适配（事件 'messages' 复数形） */
export function transportFromElectronPort(port: PortLike): RpcTransport {
	return transportFromPort(port, 'messages');
}

let callSeq = 0;

/** RPC 链路诊断日志回调（可选注入；调试「调用发出/应答送达」断点用） */
export type RpcLogger = (text: string) => void;

/** RPC 服务端：注册方法表，收到调用后执行并回传结果（异常自动转 error 结果） */
export function attachRpcHost(
	transport: RpcTransport,
	handlers: Record<string, (...args: any[]) => unknown | Promise<unknown>>,
	log?: RpcLogger
): () => void {
	log?.('RPC Host 监听已挂载（端口已启动）');
	return transport.onMessage(async (msg) => {
		const call = msg as RpcCall;
		if (!call || typeof call.id !== 'string' || typeof call.method !== 'string') return;
		log?.(`RPC 收到调用 ${call.method}（${call.id}）`);
		const handler = handlers[call.method];
		if (!handler) {
			log?.(`RPC 未知方法 ${call.method}（${call.id}）`);
			transport.send({ id: call.id, ok: false, error: `未知方法: ${call.method}` });
			return;
		}
		try {
			const result = await handler(...(call.args || []));
			transport.send({ id: call.id, ok: true, result: result === undefined ? null : result });
			log?.(`RPC 调用完成 ${call.method}（${call.id}）`);
		} catch (e) {
			transport.send({ id: call.id, ok: false, error: e instanceof Error ? e.message : String(e) });
			log?.(`RPC 调用失败 ${call.method}（${call.id}）：${e instanceof Error ? e.message : String(e)}`);
		}
	});
}

/** RPC 客户端：按 id 配对请求/响应，超时保护 */
export class RpcClient {
	private pending = new Map<
		string,
		{ resolve: (v: unknown) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> }
	>();

	private unsubscribe: () => void;

	constructor(private transport: RpcTransport, private defaultTimeoutMs = 120 * 1000, private log?: RpcLogger) {
		this.unsubscribe = transport.onMessage((msg) => {
			const res = msg as RpcResult;
			if (!res || typeof res.id !== 'string') return;
			this.log?.(`RPC 收到响应（${res.id}）ok=${String(!!res.ok)}`);
			const entry = this.pending.get(res.id);
			if (!entry) return;
			this.pending.delete(res.id);
			clearTimeout(entry.timer);
			if (res.ok) {
				entry.resolve(res.result);
			} else {
				entry.reject(new Error(res.error));
			}
		});
	}

	/** 发起调用（超时自动拒绝并清理） */
	call<T = unknown>(method: string, args: unknown[] = [], timeoutMs?: number): Promise<T> {
		const id = `rpc-${++callSeq}-${Date.now()}`;
		this.log?.(`RPC 发起调用 ${method}（${id}）`);
		return new Promise<T>((resolve, reject) => {
			const timer = setTimeout(() => {
				this.pending.delete(id);
				this.log?.(`RPC 调用超时 ${method}（${id}）`);
				reject(new Error(`RPC 调用超时: ${method}（${timeoutMs ?? this.defaultTimeoutMs}ms）`));
			}, timeoutMs ?? this.defaultTimeoutMs);
			this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject, timer });
			this.transport.send({ id, method, args });
		});
	}

	dispose(): void {
		for (const [, entry] of this.pending) {
			clearTimeout(entry.timer);
			entry.reject(new Error('RPC 连接已关闭'));
		}
		this.pending.clear();
		this.unsubscribe();
	}
}
