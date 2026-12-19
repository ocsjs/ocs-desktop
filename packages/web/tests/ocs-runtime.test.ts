import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadOCSRuntimeResources, saveOCSRuntimeCache } from '../src/utils/ocs-runtime';

const mocks = vi.hoisted(() => ({
	get: vi.fn(),
	readOCSRuntimeCache: vi.fn(),
	writeOCSRuntimeCache: vi.fn()
}));

vi.mock('../src/utils/bridge', () => ({
	bridge: {
		methods: {
			get: mocks.get,
			readOCSRuntimeCache: mocks.readOCSRuntimeCache,
			writeOCSRuntimeCache: mocks.writeOCSRuntimeCache
		}
	}
}));

const INDEX_URL = 'https://cdn.ocsjs.com/index.v2.js';
const STYLE_URL = 'https://cdn.ocsjs.com/style.css';
const CACHE = { code: 'cached-js', css: 'cached-css', time: 12345 };

function mockNetwork(code = 'remote-js', css = 'remote-css') {
	mocks.get.mockImplementation(async (url: string) => {
		if (url === INDEX_URL) return code;
		if (url === STYLE_URL) return css;
		throw new Error(`未预期的请求：${url}`);
	});
}

beforeEach(() => {
	mocks.get.mockReset();
	mocks.readOCSRuntimeCache.mockReset();
	mocks.writeOCSRuntimeCache.mockReset();
	mocks.readOCSRuntimeCache.mockResolvedValue(undefined);
});

describe('OCS 配置运行时整包加载', () => {
	it('在线 JS/CSS 均成功时返回网络版本且不提前覆盖缓存', async () => {
		mockNetwork();

		await expect(loadOCSRuntimeResources(INDEX_URL, STYLE_URL)).resolves.toEqual({
			code: 'remote-js',
			css: 'remote-css',
			source: 'network'
		});
		expect(mocks.readOCSRuntimeCache).not.toHaveBeenCalled();
		expect(mocks.writeOCSRuntimeCache).not.toHaveBeenCalled();
	});

	it('样式下载失败时回退完整缓存包，不混合远程 JS 与缓存 CSS', async () => {
		mocks.get.mockImplementation(async (url: string) => {
			if (url === INDEX_URL) return 'new-remote-js';
			throw new Error('style network error');
		});
		mocks.readOCSRuntimeCache.mockResolvedValue(CACHE);

		await expect(loadOCSRuntimeResources(INDEX_URL, STYLE_URL)).resolves.toEqual({
			code: 'cached-js',
			css: 'cached-css',
			source: 'cache',
			cachedAt: CACHE.time
		});
	});

	it('网络和无缓存同时失败时给出明确错误', async () => {
		mocks.get.mockRejectedValue(new Error('offline'));

		await expect(loadOCSRuntimeResources(INDEX_URL, STYLE_URL)).rejects.toThrow('在线加载失败且没有可用缓存：offline');
	});

	it('受控恢复优先使用缓存且不发起网络请求', async () => {
		mocks.readOCSRuntimeCache.mockResolvedValue(CACHE);

		const result = await loadOCSRuntimeResources(INDEX_URL, STYLE_URL, true);
		expect(result.source).toBe('cache');
		expect(mocks.get).not.toHaveBeenCalled();
	});

	it('受控恢复时缓存已失效则自动尝试在线版本', async () => {
		mockNetwork();

		const result = await loadOCSRuntimeResources(INDEX_URL, STYLE_URL, true);
		expect(result.source).toBe('network');
		expect(mocks.readOCSRuntimeCache).toHaveBeenCalledTimes(1);
		expect(mocks.get).toHaveBeenCalledTimes(2);
	});

	it('只有初始化成功后的网络候选才允许写入 Last Known Good', async () => {
		await saveOCSRuntimeCache(INDEX_URL, STYLE_URL, {
			code: 'remote-js',
			css: 'remote-css',
			source: 'network'
		});
		expect(mocks.writeOCSRuntimeCache).toHaveBeenCalledWith(INDEX_URL, STYLE_URL, 'remote-js', 'remote-css');

		mocks.writeOCSRuntimeCache.mockClear();
		await saveOCSRuntimeCache(INDEX_URL, STYLE_URL, {
			code: 'cached-js',
			css: 'cached-css',
			source: 'cache'
		});
		expect(mocks.writeOCSRuntimeCache).not.toHaveBeenCalled();
	});
});
