/**
 * 动态自动化脚本（DAS）运行时 RPC 客户端（DynamicAsRuntimeClient）—— 脚本侧的 page/context 代理。
 *
 * 动态自动化脚本的 run(page, configs) 拿到的 page 即本代理：
 * 选择器优先 API（无 ElementHandle），每个方法一次 RPC 往返，
 * 越权时收到 Host 侧 PermissionDeniedError 文本并以 Error 抛出。
 */
import { RpcClient, type RpcLogger, type RpcTransport } from './rpc';

/** 动态自动化脚本可用的页面代理接口（选择器优先，无活体对象） */
export interface DynamicAsPage {
	url(): Promise<string>;
	title(): Promise<string>;
	text(selector: string): Promise<string | null>;
	attr(selector: string, name: string): Promise<string | null>;
	exists(selector: string): Promise<boolean>;
	waitFor(selector: string, options?: { timeout?: number; state?: 'attached' | 'visible' | 'hidden' }): Promise<void>;
	screenshot(options?: { fullPage?: boolean }): Promise<string>;
	goto(url: string): Promise<string>;
	click(selector: string): Promise<void>;
	fill(selector: string, value: string): Promise<void>;
	press(selector: string, key: string): Promise<void>;
	evaluate<T = unknown>(expr: string, ...args: unknown[]): Promise<T>;
	route(pattern: string, action: 'abort' | 'continue'): Promise<void>;
}

export interface DynamicAsContext {
	cookies(url?: string): Promise<unknown[]>;
	addCookies(cookies: unknown[]): Promise<void>;
}

export interface DynamicAsRuntimeClient {
	page: DynamicAsPage;
	context: DynamicAsContext;
	dispose(): void;
}

export function createDynamicAsRuntimeClient(
	transport: RpcTransport,
	defaultTimeoutMs?: number,
	/** RPC 链路诊断日志（沙盒侧「调用发出/响应送达/超时」断点定位） */
	logger?: RpcLogger
): DynamicAsRuntimeClient {
	const client = new RpcClient(transport, defaultTimeoutMs, logger);

	const page: DynamicAsPage = {
		url: () => client.call<string>('page.url'),
		title: () => client.call<string>('page.title'),
		text: (selector) => client.call<string | null>('page.text', [selector]),
		attr: (selector, name) => client.call<string | null>('page.attr', [selector, name]),
		exists: (selector) => client.call<boolean>('page.exists', [selector]),
		waitFor: async (selector, options) => {
			await client.call('page.waitFor', [selector, options], options?.timeout ? options.timeout + 5000 : undefined);
		},
		screenshot: (options) => client.call<string>('page.screenshot', [options]),
		goto: (url) => client.call<string>('page.goto', [url]),
		click: async (selector) => {
			await client.call('page.click', [selector]);
		},
		fill: async (selector, value) => {
			await client.call('page.fill', [selector, value]);
		},
		press: async (selector, key) => {
			await client.call('page.press', [selector, key]);
		},
		evaluate: <T>(expr: string, ...args: unknown[]) => client.call<T>('page.evaluate', [expr, ...args]),
		route: async (pattern, action) => {
			await client.call('page.route', [pattern, action]);
		}
	};

	const context: DynamicAsContext = {
		cookies: (url) => client.call<unknown[]>('context.cookies', [url]),
		addCookies: async (cookies) => {
			await client.call('context.addCookies', [cookies]);
		}
	};

	return { page, context, dispose: () => client.dispose() };
}
