import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import AdmZip from 'adm-zip';
import { createHash } from 'crypto';
import { createRequire } from 'module';
import { quickVerifyExtension, fullVerifyExtension } from '../src/extensions/verify';

const { buildManifest } = createRequire(__filename)('../scripts/fetch-extensions.js') as {
	buildManifest: (ext: Record<string, unknown>, zipBuf: Buffer) => { icon: string; files: Record<string, string> };
};

/**
 * 内置拓展完整性校验（verify.ts）测试。
 * 使用 resources/extensions 下构建期生成的真实 zip + manifest（需先运行 pnpm fetch:extensions）；
 * 不存在时跳过（CI 未执行获取脚本的环境）。
 */
const EXT_DIR = path.join(__dirname, '..', 'resources', 'extensions');
const hasFixtures = fs
	.readdirSync(EXT_DIR, { withFileTypes: true })
	.some((f) => f.isFile() && f.name.endsWith('.manifest.json'));

const FIXTURE_EXT = {
	id: 'fixture',
	name: 'Fixture',
	version: '1.0.0',
	license: 'MIT',
	sourceUrl: 'https://example.com',
	homepage: 'https://example.com',
	description: 'fixture',
	icon: 'https://example.com/remote.png',
	format: 'zip',
	sources: []
};
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function makeExtensionZip(manifest: object, icons: Record<string, Buffer> = {}) {
	const zip = new AdmZip();
	zip.addFile('manifest.json', Buffer.from(JSON.stringify(manifest)));
	for (const [name, data] of Object.entries(icons)) zip.addFile(name, data);
	return zip.toBuffer();
}

function decodeDataIcon(icon: string) {
	return Buffer.from(icon.slice(icon.indexOf(',') + 1), 'base64');
}

let workDir: string;
beforeEach(() => {
	workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ocs-ext-verify-'));
});
afterEach(() => fs.rmSync(workDir, { recursive: true, force: true }));

function extractFixture(id: string) {
	const manifest = JSON.parse(fs.readFileSync(path.join(EXT_DIR, `${id}.manifest.json`), 'utf-8'));
	const dir = path.join(workDir, id);
	new AdmZip(path.join(EXT_DIR, `${id}.zip`)).extractAllTo(dir, true);
	return { manifest, dir };
}

(hasFixtures ? describe : describe.skip)('内置拓展完整性校验', () => {
	it('官方清单校验原始释放目录：通过', () => {
		const { manifest, dir } = extractFixture('scriptcat');
		expect(quickVerifyExtension(dir, manifest)).toBe(true);
		expect(fullVerifyExtension(dir, manifest)).toBe(true);
	});

	it('篡改单个文件内容：全量校验拒绝', () => {
		const { manifest, dir } = extractFixture('scriptcat');
		const target = path.join(dir, 'manifest.json');
		fs.writeFileSync(target, fs.readFileSync(target).toString() + ' ');
		expect(fullVerifyExtension(dir, manifest)).toBe(false);
	});

	it('删除文件：快检即拒绝', () => {
		const { manifest, dir } = extractFixture('scriptcat');
		fs.rmSync(path.join(dir, 'manifest.json'));
		expect(quickVerifyExtension(dir, manifest)).toBe(false);
		expect(fullVerifyExtension(dir, manifest)).toBe(false);
	});

	it('植入多余文件：快检即拒绝', () => {
		const { manifest, dir } = extractFixture('tampermonkey');
		fs.writeFileSync(path.join(dir, 'evil.js'), 'malicious');
		expect(quickVerifyExtension(dir, manifest)).toBe(false);
		expect(fullVerifyExtension(dir, manifest)).toBe(false);
	});

	it('同尺寸替换内容（绕过 size 快检）：全量哈希兜底拒绝', () => {
		const { manifest, dir } = extractFixture('tampermonkey');
		const target = path.join(dir, 'manifest.json');
		const content = fs.readFileSync(target, 'utf-8');
		// 替换为等长字符串（数字 5 → 6），size 不变但哈希变化
		const tampered = content.replace(/5/g, '6');
		expect(tampered.length).toBe(content.length);
		fs.writeFileSync(target, tampered);
		expect(quickVerifyExtension(dir, manifest)).toBe(true); // 快检被绕过（预期行为）
		expect(fullVerifyExtension(dir, manifest)).toBe(false); // 全量哈希兜底
	});

	it.each([
		['scriptcat', 'assets/logo.png'],
		['tampermonkey', 'images/icon48.png']
	])('%s 应用中心默认使用 zip 内本地图标', (id, iconPath) => {
		const lock = JSON.parse(fs.readFileSync(path.join(EXT_DIR, 'extensions.lock.json'), 'utf-8'));
		const ext = lock.extensions.find((item: { id: string }) => item.id === id);
		const manifest = buildManifest(ext, fs.readFileSync(path.join(EXT_DIR, `${id}.zip`)));
		expect(manifest.icon).toMatch(/^data:image\/png;base64,/);
		const iconHash = createHash('sha256').update(decodeDataIcon(manifest.icon)).digest('hex');
		expect(iconHash).toBe(manifest.files[iconPath]);
	});
});

describe('应用中心本地图标提取', () => {
	it('多尺寸图标优先选择接近 48px 的资源', () => {
		const selected = Buffer.concat([PNG, Buffer.from([48])]);
		const zip = makeExtensionZip(
			{ icons: { 16: 'icon16.png', 48: 'icon48.png', 128: 'icon128.png' } },
			{
				'icon16.png': Buffer.concat([PNG, Buffer.from([16])]),
				'icon48.png': selected,
				'icon128.png': Buffer.concat([PNG, Buffer.from([128])])
			}
		);
		const manifest = buildManifest(FIXTURE_EXT, zip);
		expect(decodeDataIcon(manifest.icon)).toEqual(selected);
	});

	it('没有本地图标时保留远程地址', () => {
		const manifest = buildManifest(FIXTURE_EXT, makeExtensionZip({ manifest_version: 3 }));
		expect(manifest.icon).toBe(FIXTURE_EXT.icon);
	});

	it('目录穿越和伪造图片不会进入清单', () => {
		const traversal = buildManifest(
			FIXTURE_EXT,
			makeExtensionZip({ icons: { 48: '../icon.png' } }, { 'icon.png': PNG })
		);
		expect(traversal.icon).toBe(FIXTURE_EXT.icon);

		const fake = buildManifest(
			FIXTURE_EXT,
			makeExtensionZip({ icons: { 48: 'icon.png' } }, { 'icon.png': Buffer.from('not-an-image') })
		);
		expect(fake.icon).toBe(FIXTURE_EXT.icon);
	});
});
