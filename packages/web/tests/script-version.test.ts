import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StoreUserScript } from '../src/store';
import { fetchRemoteVersion, filterScriptsNeedingInstall } from '../src/utils/script-version';

const mocks = vi.hoisted(() => ({
	getWithStatus: vi.fn(),
	store: { render: { setting: { browser: { forceUpdateScript: false } } } }
}));

vi.mock('../src/utils/bridge', () => ({
	bridge: { methods: { getWithStatus: mocks.getWithStatus } }
}));

vi.mock('../src/store', () => ({ store: mocks.store }));

const SCRIPT_URL = 'https://cdn.ocsjs.com/ocs.user.js';
const META_URL = 'https://cdn.ocsjs.com/ocs.meta.js';

function scriptSource(version: string) {
	return `// ==UserScript==\n// @name OCS 网课助手\n// @version ${version}\n// ==/UserScript==\n`;
}

function makeScript(lastInstalledVersion = '5.8.0'): StoreUserScript {
	return {
		id: 1,
		url: SCRIPT_URL,
		enable: true,
		isLocalScript: false,
		isInternetLinkScript: true,
		lastInstalledVersion,
		info: { code_url: SCRIPT_URL, version: '5.8.0' }
	} as StoreUserScript;
}

function mockMetaMissingWithScriptVersion(version: string) {
	mocks.getWithStatus.mockImplementation(async (url: string) => {
		if (url === META_URL) return { status: 404 };
		if (url === SCRIPT_URL) return { status: 200, data: scriptSource(version) };
		throw new Error(`未预期的请求：${url}`);
	});
}

beforeEach(() => {
	mocks.getWithStatus.mockReset();
	mocks.store.render.setting.browser.forceUpdateScript = false;
});

describe('用户脚本远程版本检测', () => {
	it('meta.js 返回 404 时回退解析完整脚本', async () => {
		mockMetaMissingWithScriptVersion('5.8.1');

		await expect(fetchRemoteVersion(SCRIPT_URL)).resolves.toEqual({ version: '5.8.1', metaSupported: false });
		expect(mocks.getWithStatus).toHaveBeenNthCalledWith(1, META_URL, { timeout: 5000 });
		expect(mocks.getWithStatus).toHaveBeenNthCalledWith(2, SCRIPT_URL, { timeout: 5000 });
	});

	it('完整脚本也获取失败时跳过本次检查，不使用过期缓存版本', async () => {
		mocks.getWithStatus.mockImplementation(async (url: string) => {
			if (url === META_URL) return { status: 404 };
			throw new Error('network error');
		});

		const result = await filterScriptsNeedingInstall([makeScript()], {
			profileInitialized: true,
			profileInstalledVersions: { '1': '5.8.0' }
		});

		expect(result).toEqual([]);
	});
});

describe('浏览器 profile 更新判断', () => {
	it('旧实例的缓存版本与安装记录相等时仍根据正文更新到 5.8.1', async () => {
		mockMetaMissingWithScriptVersion('5.8.1');

		const result = await filterScriptsNeedingInstall([makeScript()], {
			profileInitialized: true,
			profileInstalledVersions: { '1': '5.8.0' }
		});

		expect(result).toHaveLength(1);
		expect(result[0].latestVersion).toBe('5.8.1');
	});

	it('其他实例已写入全局 5.8.1 时当前旧实例仍需更新', async () => {
		mockMetaMissingWithScriptVersion('5.8.1');

		const result = await filterScriptsNeedingInstall([makeScript('5.8.1')], {
			profileInitialized: true,
			profileInstalledVersions: { '1': '5.8.0' }
		});

		expect(result).toHaveLength(1);
		expect(result[0].latestVersion).toBe('5.8.1');
	});

	it('历史 profile 没有版本清单时重装一次以建立独立记录', async () => {
		const result = await filterScriptsNeedingInstall([makeScript('5.8.1')], {
			profileInitialized: true,
			profileInstalledVersions: {}
		});

		expect(result).toHaveLength(1);
		expect(mocks.getWithStatus).not.toHaveBeenCalled();
	});

	it('当前 profile 已是远程版本时跳过安装', async () => {
		mockMetaMissingWithScriptVersion('5.8.1');

		const result = await filterScriptsNeedingInstall([makeScript('5.8.0')], {
			profileInitialized: true,
			profileInstalledVersions: { '1': '5.8.1' }
		});

		expect(result).toEqual([]);
	});
});
