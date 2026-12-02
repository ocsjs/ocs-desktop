import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
	CHROME_INTEGRITY_MANIFEST_FILENAME,
	writeChromeIntegrityManifest,
	readChromeIntegrityManifest,
	quickVerifyChromeIntegrity,
	fullVerifyChromeIntegrity,
	missingChromeKeyFiles
} from '../src/tasks/chrome.integrity';

/**
 * 内置浏览器（CfT）完整性校验（chrome.integrity.ts）测试。
 * 用临时目录模拟浏览器安装目录（无需真实 CfT 二进制）。
 */

let workDir: string;
let chromeDir: string;
let executablePath: string;

/** 构造一个最小的"浏览器目录"（win/linux 扁平布局） */
function makeChromeDir() {
	fs.mkdirSync(path.join(chromeDir, 'locales'), { recursive: true });
	fs.writeFileSync(executablePath, 'MZ-fake-chrome');
	fs.writeFileSync(path.join(chromeDir, 'icudtl.dat'), 'icu-data');
	fs.writeFileSync(path.join(chromeDir, 'resources.pak'), 'resources');
	fs.writeFileSync(path.join(chromeDir, 'locales', 'zh-CN.pak'), 'zh');
	fs.writeFileSync(path.join(chromeDir, 'locales', 'en-US.pak'), 'en');
}

beforeEach(() => {
	workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ocs-chrome-integrity-'));
	chromeDir = path.join(workDir, 'chrome');
	executablePath = path.join(chromeDir, process.platform === 'win32' ? 'chrome.exe' : 'chrome');
	makeChromeDir();
});
afterEach(() => fs.rmSync(workDir, { recursive: true, force: true }));

describe('内置浏览器完整性校验', () => {
	it('安装后生成基准清单：快检与全量校验均通过', async () => {
		await writeChromeIntegrityManifest(chromeDir);
		const manifest = readChromeIntegrityManifest(chromeDir);
		expect(manifest).toBeDefined();
		expect(manifest!.files[CHROME_INTEGRITY_MANIFEST_FILENAME]).toBeUndefined();
		expect(quickVerifyChromeIntegrity(chromeDir, manifest!)).toBe(true);
		expect(await fullVerifyChromeIntegrity(chromeDir, manifest!)).toBeNull();
	});

	it('杀软删除资源文件：快检即拒绝，全量给出缺失详情', async () => {
		await writeChromeIntegrityManifest(chromeDir);
		const manifest = readChromeIntegrityManifest(chromeDir)!;
		fs.rmSync(path.join(chromeDir, 'resources.pak'));
		expect(quickVerifyChromeIntegrity(chromeDir, manifest)).toBe(false);
		const detail = await fullVerifyChromeIntegrity(chromeDir, manifest);
		expect(detail).toContain('resources.pak');
	});

	it('杀软篡改文件内容：全量哈希拒绝', async () => {
		await writeChromeIntegrityManifest(chromeDir);
		const manifest = readChromeIntegrityManifest(chromeDir)!;
		fs.writeFileSync(path.join(chromeDir, 'icudtl.dat'), 'poisoned-icu-data');
		expect(await fullVerifyChromeIntegrity(chromeDir, manifest)).toContain('icudtl.dat');
	});

	it('基准清单文件本身不参与校验（不会被误判为多余文件）', async () => {
		await writeChromeIntegrityManifest(chromeDir);
		const manifest = readChromeIntegrityManifest(chromeDir)!;
		expect(quickVerifyChromeIntegrity(chromeDir, manifest)).toBe(true);
	});

	it('无基准清单的旧安装：关键文件齐全通过', () => {
		if (process.platform === 'darwin') return;
		expect(missingChromeKeyFiles(chromeDir, executablePath)).toEqual([]);
	});

	it('无基准清单的旧安装：resources.pak / locales 缺失被检出', () => {
		if (process.platform === 'darwin') return;
		fs.rmSync(path.join(chromeDir, 'resources.pak'));
		fs.rmSync(path.join(chromeDir, 'locales'), { recursive: true, force: true });
		const missing = missingChromeKeyFiles(chromeDir, executablePath);
		expect(missing).toContain('resources.pak');
		expect(missing.some((m) => m.startsWith('locales'))).toBe(true);
	});

	// ===== 杀软破坏手法检测单例 =====

	it('同长度覆写（保持文件大小）：快检无法发现，全量哈希兜底检出', async () => {
		await writeChromeIntegrityManifest(chromeDir);
		const manifest = readChromeIntegrityManifest(chromeDir)!;
		// icudtl.dat 原内容 'icu-data'（8 字节），同长度覆写为 'bad-data'（8 字节），
		// 文件数与总字节均未变 → 快检通过（快检只是前置筛，不兜内容篡改）
		fs.writeFileSync(path.join(chromeDir, 'icudtl.dat'), 'bad-data');
		expect(quickVerifyChromeIntegrity(chromeDir, manifest)).toBe(true);
		expect(await fullVerifyChromeIntegrity(chromeDir, manifest)).toContain('icudtl.dat');
	});

	it('杀软删除整个 locales 目录：快检即拒绝，全量给出目录级缺失详情', async () => {
		await writeChromeIntegrityManifest(chromeDir);
		const manifest = readChromeIntegrityManifest(chromeDir)!;
		fs.rmSync(path.join(chromeDir, 'locales'), { recursive: true, force: true });
		expect(quickVerifyChromeIntegrity(chromeDir, manifest)).toBe(false);
		const detail = await fullVerifyChromeIntegrity(chromeDir, manifest);
		expect(detail).toContain('locales/');
	});

	it('杀软截断文件为 0 字节（隔离占位）：快检与全量均拒绝', async () => {
		await writeChromeIntegrityManifest(chromeDir);
		const manifest = readChromeIntegrityManifest(chromeDir)!;
		fs.writeFileSync(path.join(chromeDir, 'resources.pak'), '');
		expect(quickVerifyChromeIntegrity(chromeDir, manifest)).toBe(false);
		expect(await fullVerifyChromeIntegrity(chromeDir, manifest)).toContain('resources.pak');
	});

	it('杀软改写可执行文件本体：全量哈希检出', async () => {
		await writeChromeIntegrityManifest(chromeDir);
		const manifest = readChromeIntegrityManifest(chromeDir)!;
		fs.appendFileSync(executablePath, '-patched');
		expect(await fullVerifyChromeIntegrity(chromeDir, manifest)).toContain(
			process.platform === 'win32' ? 'chrome.exe' : 'chrome'
		);
	});

	it('目录内新增文件（杀软隔离残留/浏览器运行期缓存）：快检可疑但全量不误判', async () => {
		await writeChromeIntegrityManifest(chromeDir);
		const manifest = readChromeIntegrityManifest(chromeDir)!;
		fs.writeFileSync(path.join(chromeDir, 'injected.dll'), 'extra');
		// 快检：文件数增加 → 可疑
		expect(quickVerifyChromeIntegrity(chromeDir, manifest)).toBe(false);
		// 全量校验只比对清单内文件：多余文件不算损坏（浏览器运行期会写入缓存，
		// 宁可漏判不可误判，避免用户被反复引导重装）
		expect(await fullVerifyChromeIntegrity(chromeDir, manifest)).toBeNull();
	});

	it('多文件同时被破坏：缺失与被篡改详情聚合展示', async () => {
		await writeChromeIntegrityManifest(chromeDir);
		const manifest = readChromeIntegrityManifest(chromeDir)!;
		fs.rmSync(path.join(chromeDir, 'resources.pak'));
		fs.writeFileSync(path.join(chromeDir, 'icudtl.dat'), 'tampered-content');
		const detail = await fullVerifyChromeIntegrity(chromeDir, manifest);
		expect(detail).toContain('缺失 1 个文件');
		expect(detail).toContain('1 个文件被篡改');
		expect(detail).toContain('resources.pak');
		expect(detail).toContain('icudtl.dat');
	});

	it('基准清单被杀软一并删除：降级为关键文件检查，资源齐全不误判', async () => {
		await writeChromeIntegrityManifest(chromeDir);
		fs.rmSync(path.join(chromeDir, CHROME_INTEGRITY_MANIFEST_FILENAME));
		expect(readChromeIntegrityManifest(chromeDir)).toBeUndefined();
		if (process.platform === 'darwin') return;
		expect(missingChromeKeyFiles(chromeDir, executablePath)).toEqual([]);
	});

	it('基准清单被篡改为非法 JSON：读取返回 undefined（走降级路径不误判）', async () => {
		await writeChromeIntegrityManifest(chromeDir);
		fs.writeFileSync(path.join(chromeDir, CHROME_INTEGRITY_MANIFEST_FILENAME), 'not-json{{{');
		expect(readChromeIntegrityManifest(chromeDir)).toBeUndefined();
	});
});
