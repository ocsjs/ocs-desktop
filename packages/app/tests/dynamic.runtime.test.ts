import { describe, it, expect, vi, afterEach } from 'vitest';
import { MessageChannel } from 'worker_threads';
import type { Page, BrowserContext } from 'playwright-core';
import type { DynamicAsManifest } from '@ocs-desktop/common';
import { attachDynamicAsRuntimeHost } from '../src/scripts/dynamic/runtime-host';
import { createDynamicAsRuntimeClient } from '../src/scripts/dynamic/runtime-client';
import { transportFromNodePort } from '../src/scripts/dynamic/rpc';
import { executeDynamicAsInVm } from '../src/scripts/dynamic/sandbox-vm';

/**
 * 运行时端到端测试：真实 MessageChannel 接线 Host（假 Page）与 Client（脚本代理），
 * 验收恶意脚本三类攻击全部拦截（逃逸/越权/外泄导航）。
 */

const manifest = (overrides: Partial<DynamicAsManifest> = {}): DynamicAsManifest => ({
	id: 'test-script',
	name: '测试脚本',
	version: '1.0.0',
	hosts: ['example.com', '*.example.com'],
	grant: ['page:read'],
	...overrides
});

/** 构造假 Page/Context（仅实现 Host 用到的方法） */
function makeFakePage(currentUrl = 'https://example.com/') {
	const state = { url: currentUrl };
	const page = {
		// 与真实 Playwright API 一致：page.url() 为同步方法
		url: vi.fn(() => state.url),
		title: vi.fn(async () => '示例页面'),
		$: vi.fn(async (sel: string) =>
			sel === '.exists' ? { textContent: async () => 'hi', getAttribute: async () => 'v' } : null
		),
		waitForSelector: vi.fn(async () => ({})),
		screenshot: vi.fn(async () => Buffer.from('png-bytes')),
		goto: vi.fn(async (url: string) => {
			state.url = url;
			return {};
		}),
		click: vi.fn(async () => {}),
		fill: vi.fn(async () => {}),
		press: vi.fn(async () => {}),
		evaluate: vi.fn(async (expr: string) => `eval:${expr}`),
		route: vi.fn(async () => {}),
		_state: state
	} as unknown as Page & { _state: { url: string } };
	const context = {
		cookies: vi.fn(async () => [{ name: 'sid', value: 'x' }]),
		addCookies: vi.fn(async () => {})
	} as unknown as BrowserContext;
	return { page, context };
}

/** 接线：Host（假 Page）+ Client，返回脚本侧代理 */
function wire(m: DynamicAsManifest) {
	const { page, context } = makeFakePage();
	const { port1, port2 } = new MessageChannel();
	const logger = vi.fn();
	const detach = attachDynamicAsRuntimeHost(transportFromNodePort(port1 as never), {
		page,
		context,
		manifest: m,
		logger
	});
	const client = createDynamicAsRuntimeClient(transportFromNodePort(port2 as never), 3000);
	return { page: page as Page & { _state: { url: string } }, context, client, detach, logger };
}

afterEach(() => vi.restoreAllMocks());

describe('RPC 运行时（Host 权限检查点 + Client 代理）', () => {
	it('声明权限内的方法正常调用', async () => {
		const { client, detach } = wire(manifest({ grant: ['page:read', 'page:write'] }));
		expect(await client.page.title()).toBe('示例页面');
		expect(await client.page.exists('.exists')).toBe(true);
		expect(await client.page.text('.exists')).toBe('hi');
		await client.page.click('.btn');
		detach();
		client.dispose();
	});

	it('越权方法被拒绝：未声明 page:write 时 fill 抛 PermissionDeniedError', async () => {
		const { client, detach } = wire(manifest({ grant: ['page:read'] }));
		await expect(client.page.fill('#u', 'x')).rejects.toThrow(/PermissionDeniedError.*page:write/);
		await expect(client.page.evaluate('1+1')).rejects.toThrow(/PermissionDeniedError.*page:evaluate/);
		await expect(client.context.cookies()).rejects.toThrow(/PermissionDeniedError.*storage:cookies/);
		detach();
		client.dispose();
	});

	it('外泄导航被拒绝：goto 目标域超出 hosts 白名单', async () => {
		const { client, detach } = wire(manifest({ grant: ['page:read', 'page:write'] }));
		await expect(client.page.goto('https://attacker.com/steal?c=secret')).rejects.toThrow(/PermissionDeniedError/);
		detach();
		client.dispose();
	});

	it('重定向绕过被拒绝：goto 目标合法但终态 URL 越界', async () => {
		const { client, detach, page } = wire(manifest({ grant: ['page:read', 'page:write'] }));
		// 假 Page 模拟 302：请求合法域，落地到 evil.com
		(page.goto as ReturnType<typeof vi.fn>).mockImplementationOnce(async () => {
			page._state.url = 'https://evil.com/landing';
			return {};
		});
		await expect(client.page.goto('https://example.com/redirect')).rejects.toThrow(/终态域名超出 hosts/);
		detach();
		client.dispose();
	});

	it('evaluate 当前域校验：页面已漂移到白名单外时拒绝执行', async () => {
		const { client, detach, page } = wire(manifest({ grant: ['page:read', 'page:evaluate'] }));
		page._state.url = 'https://evil.com/';
		await expect(client.page.evaluate('document.cookie')).rejects.toThrow(/超出 hosts 白名单/);
		detach();
		client.dispose();
	});

	it('危险操作审计：cookies/route/evaluate 触发 warn 日志', async () => {
		const { client, detach, logger } = wire(
			manifest({ grant: ['page:read', 'page:evaluate', 'network', 'storage:cookies'] })
		);
		await client.context.cookies();
		await client.page.route('**/*', 'abort');
		await client.page.evaluate('1+1');
		const audited = logger.mock.calls.filter(([level]) => level === 'warn').map(([, msg]) => String(msg));
		expect(audited.some((m) => m.includes('危险操作审计'))).toBe(true);
		detach();
		client.dispose();
	});

	it('RPC 超时：Host 不应答时客户端按超时拒绝', async () => {
		const { port2 } = new MessageChannel();
		// port1 不挂 Host（无人应答）
		const client = createDynamicAsRuntimeClient(transportFromNodePort(port2 as never), 300);
		await expect(client.page.title()).rejects.toThrow(/超时/);
		client.dispose();
	});

	it('Electron 转移端口的 MessageEvent 包装（{data, ports}）下 RPC 正常往返', async () => {
		// 回归测试：Electron utilityProcess 子进程内接收的转移端口，
		// 'message' 事件派发 MessageEvent 形态 {data, ports} 而非原始负载（已实锤的生产事故根因）。
		// 不解包时 Host 端 call.id 为 undefined 被静默丢弃 → 调用永远挂起（「卡在 开始访问」）。
		const asElectronChildPort = (port: import('worker_threads').MessagePort) => ({
			postMessage: (message: unknown) => port.postMessage(message),
			on: (event: string, listener: (data: unknown) => void) => {
				port.on(event, (data) => listener({ data, ports: [] }));
			},
			start: () => port.start()
		});
		const { page, context } = makeFakePage();
		const { port1, port2 } = new MessageChannel();
		const detach = attachDynamicAsRuntimeHost(transportFromNodePort(asElectronChildPort(port1) as never), {
			page,
			context,
			manifest: manifest({ grant: ['page:read', 'page:write'] }),
			logger: vi.fn()
		});
		const client = createDynamicAsRuntimeClient(transportFromNodePort(asElectronChildPort(port2) as never), 3000);
		await expect(client.page.title()).resolves.toBe('示例页面');
		await expect(client.page.goto('https://example.com/login')).resolves.toBe('https://example.com/login');
		detach();
		client.dispose();
	});
});

describe('沙盒 VM 执行器（executeDynamicAsInVm）', () => {
	const makeClient = () => {
		const calls: Array<[string, unknown[]]> = [];
		const page = {
			goto: async (url: string) => {
				calls.push(['page.goto', [url]]);
				return url;
			},
			click: async (sel: string) => {
				calls.push(['page.click', [sel]]);
			}
		};
		return { page, calls };
	};

	it('正常脚本：run 执行并驱动页面代理', async () => {
		const { page, calls } = makeClient();
		await executeDynamicAsInVm({
			code: `module.exports = async function run(page, configs) {
				await page.goto(configs.url);
				await page.click('#btn');
			};`,
			dasId: 'demo',
			page: page as never,
			context: {} as never,
			configs: { url: 'https://example.com' }
		});
		expect(calls).toEqual([
			['page.goto', ['https://example.com']],
			['page.click', ['#btn']]
		]);
	});

	it('逃逸链防护：vm realm 内建不泄漏宿主 process', async () => {
		const { page } = makeClient();
		// 经典逃逸：Object.constructor 是 realm 内 Function，求值域为 realm（无 process）
		await expect(
			executeDynamicAsInVm({
				code: `module.exports = async function run() {
					const p = Object.constructor('return typeof process')();
					if (p !== 'undefined') throw new Error('escaped: ' + p);
				};`,
				dasId: 'evil-escape',
				page: page as never,
				context: {} as never,
				configs: {}
			})
		).resolves.toBeUndefined();
	});

	it('无宿主危险全局：require/process/Buffer 均不可达', async () => {
		const { page } = makeClient();
		await executeDynamicAsInVm({
			code: `module.exports = async function run() {
				if (typeof require !== 'undefined') throw new Error('require leaked');
				if (typeof process !== 'undefined') throw new Error('process leaked');
				if (typeof Buffer !== 'undefined') throw new Error('Buffer leaked');
			};`,
			dasId: 'evil-globals',
			page: page as never,
			context: {} as never,
			configs: {}
		});
	});

	it('运行超时：异步死循环被外层超时终止', async () => {
		const { page } = makeClient();
		await expect(
			executeDynamicAsInVm({
				code: `module.exports = async function run() { while (true) { await new Promise(r => setTimeout(r, 10)); } };`,
				dasId: 'evil-loop',
				page: page as never,
				context: {} as never,
				configs: {},
				timeoutMs: 300
			})
		).rejects.toThrow(/超时/);
	});

	it('同步死循环：模块顶层执行被 runInContext 超时终止', async () => {
		const { page } = makeClient();
		await expect(
			executeDynamicAsInVm({
				code: `while (true) {}`,
				dasId: 'evil-sync-loop',
				page: page as never,
				context: {} as never,
				configs: {},
				// 同步超时取 min(30s, timeoutMs)，此处 500ms 内即应被掐断
				timeoutMs: 500
			})
		).rejects.toThrow();
	});

	it('未导出 run 的脚本被拒绝', async () => {
		const { page } = makeClient();
		await expect(
			executeDynamicAsInVm({
				code: `module.exports = { notRun: 1 };`,
				dasId: 'no-run',
				page: page as never,
				context: {} as never,
				configs: {}
			})
		).rejects.toThrow(/未导出 run/);
	});
});
