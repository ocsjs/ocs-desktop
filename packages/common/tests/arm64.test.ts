import { describe, it, expect } from 'vitest';
import { isBrowserMajorSupported, SUPPORTED_BROWSER_MAX_MAJOR } from '../src/constants';
import {
	BUILTIN_CHROME_SHA256,
	LINUX_ARM64_CHROME_URL,
	getChromeDownloadSources,
	resolveCftPlatform
} from '../src/utils/chrome.source';

describe('linux-arm64 浏览器适配', () => {
	describe('isBrowserMajorSupported', () => {
		it('非 linux-arm64 平台受 137 主版本上限约束', () => {
			expect(isBrowserMajorSupported(137, { platform: 'linux', arch: 'x64' })).toBe(true);
			expect(isBrowserMajorSupported(138, { platform: 'linux', arch: 'x64' })).toBe(false);
			expect(isBrowserMajorSupported(SUPPORTED_BROWSER_MAX_MAJOR, { platform: 'win32', arch: 'x64' })).toBe(true);
			expect(isBrowserMajorSupported(SUPPORTED_BROWSER_MAX_MAJOR + 1, { platform: 'win32', arch: 'x64' })).toBe(false);
		});

		it('未传入平台/架构信息（如纯浏览器降级）仍按上限判断', () => {
			expect(isBrowserMajorSupported(137, { platform: 'linux', arch: undefined })).toBe(true);
			expect(isBrowserMajorSupported(156, { platform: 'linux', arch: undefined })).toBe(false);
		});

		it('linux-arm64 平台豁免 137 上限（Debian Chromium 保留 --load-extension）', () => {
			expect(isBrowserMajorSupported(156, { platform: 'linux', arch: 'arm64' })).toBe(true);
			expect(isBrowserMajorSupported(137, { platform: 'linux', arch: 'arm64' })).toBe(true);
		});
	});

	describe('chrome.source', () => {
		it('resolveCftPlatform 支持 linux-arm64', () => {
			expect(resolveCftPlatform('linux', 'arm64')).toBe('linux-arm64');
			expect(resolveCftPlatform('linux', 'x64')).toBe('linux64');
		});

		it('linux-arm64 提供 SHA256 与单一 OCS 自建下载源', () => {
			expect(BUILTIN_CHROME_SHA256['linux-arm64']).toMatch(/^[0-9a-f]{64}$/);
			const sources = getChromeDownloadSources(undefined, 'linux-arm64');
			expect(sources).toEqual([
				{
					type: 'ocs-cdn',
					name: 'OCS ARM64 内置浏览器源',
					url: LINUX_ARM64_CHROME_URL
				}
			]);
		});
	});
});
