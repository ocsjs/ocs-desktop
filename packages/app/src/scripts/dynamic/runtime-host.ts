/**
 * 动态自动化脚本（DAS）运行时 RPC 宿主（DynamicAsRuntimeHost）—— 权限检查点。
 *
 * 运行在持有真实 Playwright Page 的进程（worker），
 * 动态自动化脚本经 RPC 调用的每个方法在此做：
 * 1. 权限校验（PermissionEngine.check，grant 维度）
 * 2. URL 白名单校验（goto 目标域 + evaluate 当前域，hosts 维度）
 * 3. 危险操作审计日志（cookies 导出 / route 拦截 / evaluate 固定 warn 级）
 *
 * 协议只传 JSON 可序列化值，ElementHandle 等活体对象不暴露
 * （元素级操作一律选择器或 evaluate 字符串完成）。
 */
import type { Page, BrowserContext } from 'playwright-core';
import { PermissionEngine, matchHosts, type DynamicAsManifest } from '@ocs-desktop/common';
import { attachRpcHost, type RpcTransport } from './rpc';

export interface RuntimeHostOptions {
	page: Page;
	context: BrowserContext;
	manifest: DynamicAsManifest;
	/** 审计日志（默认 console） */
	logger?: (level: 'info' | 'warn', message: string, meta?: Record<string, unknown>) => void;
}

function permissionDenied(method: string): Error {
	const required = PermissionEngine.requiredPermission(method);
	return new Error(`PermissionDeniedError: method "${method}" requires "${required ?? 'unknown'}" permission`);
}

/** 挂载运行时 Host 到 RPC 传输层，返回卸载函数 */
export function attachDynamicAsRuntimeHost(transport: RpcTransport, opts: RuntimeHostOptions): () => void {
	const { page, context, manifest } = opts;
	const log = opts.logger ?? (() => undefined);
	const grants = manifest.grant;

	const guard = (method: string, url?: string) => {
		if (!PermissionEngine.check(grants, method, url, url !== undefined ? manifest.hosts : undefined)) {
			log('warn', `[das:${manifest.id}] 越权调用被拒绝`, { method, url });
			throw permissionDenied(method);
		}
	};

	const audit = (method: string, meta?: Record<string, unknown>) => {
		log('warn', `[das:${manifest.id}] 危险操作审计`, { method, ...meta });
	};

	// RPC 链路日志并入 Host 审计通道（opts.logger，如 worker stdout）：可确认调用是否抵达 Host
	return attachRpcHost(
		transport,
		{
			// ===== page:read =====
			'page.url': async () => {
				guard('page.url');
				return page.url();
			},
			'page.title': async () => {
				guard('page.title');
				return page.title();
			},
			'page.text': async (selector: string) => {
				guard('page.text');
				const el = await page.$(selector);
				return el ? el.textContent() : null;
			},
			'page.attr': async (selector: string, name: string) => {
				guard('page.attr');
				const el = await page.$(selector);
				return el ? el.getAttribute(name) : null;
			},
			'page.exists': async (selector: string) => {
				guard('page.exists');
				return (await page.$(selector)) !== null;
			},
			'page.waitFor': async (
				selector: string,
				options?: { timeout?: number; state?: 'attached' | 'visible' | 'hidden' }
			) => {
				guard('page.waitFor');
				await page.waitForSelector(selector, {
					timeout: options?.timeout ?? 30 * 1000,
					state: options?.state ?? 'visible'
				});
				return null;
			},
			'page.screenshot': async (options?: { fullPage?: boolean }) => {
				guard('page.screenshot');
				const buf = await page.screenshot({ fullPage: options?.fullPage ?? false });
				// 序列化为 base64（Buffer 不可跨 structured clone）
				return buf.toString('base64');
			},

			// ===== page:write =====
			'page.goto': async (url: string) => {
				guard('page.goto', url);
				await page.goto(url, { waitUntil: 'domcontentloaded' });
				// 重定向后终态 URL 同样受白名单约束（防 302 跳转绕过）
				const finalUrl = page.url();
				if (!matchHosts(finalUrl, manifest.hosts)) {
					throw new Error(`PermissionDeniedError: 导航终态域名超出 hosts 白名单: ${finalUrl}`);
				}
				return finalUrl;
			},
			'page.click': async (selector: string) => {
				guard('page.click');
				await page.click(selector);
				return null;
			},
			'page.fill': async (selector: string, value: string) => {
				guard('page.fill');
				await page.fill(selector, String(value));
				return null;
			},
			'page.press': async (selector: string, key: string) => {
				guard('page.press');
				await page.press(selector, String(key));
				return null;
			},

			// ===== page:evaluate（独立高危权限 + 当前域白名单） =====
			'page.evaluate': async (expr: string, ...args: unknown[]) => {
				guard('page.evaluate');
				if (typeof expr !== 'string') {
					throw new Error('evaluate 仅接受字符串表达式（函数无法跨进程序列化）');
				}
				const currentUrl = page.url();
				if (!matchHosts(currentUrl, manifest.hosts)) {
					throw new Error(`PermissionDeniedError: 当前页面域名超出 hosts 白名单: ${currentUrl}`);
				}
				audit('page.evaluate', { expr: expr.slice(0, 120) });
				return page.evaluate(expr, ...args);
			},

			// ===== network =====
			'page.route': async (pattern: string, action: 'abort' | 'continue') => {
				guard('page.route');
				if (action !== 'abort' && action !== 'continue') {
					throw new Error(`非法 route 动作: ${String(action)}（仅支持 abort/continue）`);
				}
				audit('page.route', { pattern, action });
				await page.route(pattern, (route) => (action === 'abort' ? route.abort() : route.continue()));
				return null;
			},

			// ===== storage:cookies（会话窃取主防线，固定审计） =====
			'context.cookies': async (url?: string) => {
				guard('context.cookies');
				audit('context.cookies', { url });
				return context.cookies(url ? [url] : undefined);
			},
			'context.addCookies': async (cookies: Parameters<BrowserContext['addCookies']>[0]) => {
				guard('context.addCookies');
				audit('context.addCookies', { count: Array.isArray(cookies) ? cookies.length : 0 });
				await context.addCookies(cookies);
				return null;
			}
			// RPC 链路诊断（接收/完成/失败），经 opts.logger 输出到 worker stdout
		},
		(text) => log('info', `[das:${manifest.id}] ${text}`)
	);
}
