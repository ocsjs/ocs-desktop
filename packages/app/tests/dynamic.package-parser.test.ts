import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import AdmZip from 'adm-zip';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { parsePackage, digestDirectInput, PackageParseError } from '../src/scripts/dynamic/package-parser';

let workDir: string;

const VALID_MANIFEST = {
	id: 'demo-login',
	name: '示例脚本',
	version: '1.0.0',
	hosts: ['example.com'],
	grant: ['page:read', 'page:write'],
	configs: {
		username: { label: '手机号', type: 'text', required: true, pattern: '^1[3-9]\\d{9}$' },
		password: { label: '密码', type: 'password' }
	}
};

const VALID_CODE = 'module.exports = async function run(page, configs) { await page.goto(configs.url); };';

/** 在临时目录构造 .ocspkg 包 */
function makePackage(entries: Record<string, string>, name = 'test.ocspkg'): string {
	const zip = new AdmZip();
	for (const [entryName, content] of Object.entries(entries)) {
		zip.addFile(entryName, Buffer.from(content, 'utf-8'));
	}
	const pkgPath = path.join(workDir, name);
	zip.writeZip(pkgPath);
	return pkgPath;
}

beforeEach(() => {
	workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ocs-ocspkg-test-'));
});
afterEach(() => fs.rmSync(workDir, { recursive: true, force: true }));

describe('PackageParser（.ocspkg 解析，零代码执行）', () => {
	it('合法包解析出 manifest/code/sha256/readme', async () => {
		const pkgPath = makePackage({
			'manifest.json': JSON.stringify(VALID_MANIFEST),
			'code.js': VALID_CODE,
			'README.md': '# 说明'
		});
		const result = await parsePackage(pkgPath);
		expect(result.manifest.id).toBe('demo-login');
		expect(result.manifest.configs?.username?.pattern).toBe('^1[3-9]\\d{9}$');
		expect(result.code).toBe(VALID_CODE);
		expect(result.sha256).toMatch(/^[0-9a-f]{64}$/);
		expect(result.readme).toBe('# 说明');
	});

	it('缺少 manifest.json / code.js 被拒', async () => {
		await expect(parsePackage(makePackage({ 'code.js': VALID_CODE }))).rejects.toThrow(/manifest\.json/);
		await expect(parsePackage(makePackage({ 'manifest.json': JSON.stringify(VALID_MANIFEST) }))).rejects.toThrow(
			/code\.js/
		);
	});

	it('manifest 结构非法被拒（含具体错误原因）', async () => {
		const bad = { ...VALID_MANIFEST, grant: ['hack:all'] };
		await expect(
			parsePackage(makePackage({ 'manifest.json': JSON.stringify(bad), 'code.js': VALID_CODE }))
		).rejects.toThrow(/hack:all/);
	});

	it('非 ZIP 文件与不存在文件被拒', async () => {
		const fakePath = path.join(workDir, 'fake.ocspkg');
		fs.writeFileSync(fakePath, 'not a zip');
		await expect(parsePackage(fakePath)).rejects.toThrow(PackageParseError);
		await expect(parsePackage(path.join(workDir, 'missing.ocspkg'))).rejects.toThrow(/不存在/);
	});

	it('空 code.js 被拒', async () => {
		await expect(
			parsePackage(makePackage({ 'manifest.json': JSON.stringify(VALID_MANIFEST), 'code.js': '  ' }))
		).rejects.toThrow(/为空/);
	});
});

describe('digestDirectInput（直调通道校验与哈希）', () => {
	it('合法直调输入产出 manifest 与哈希', () => {
		const result = digestDirectInput(VALID_MANIFEST, VALID_CODE);
		expect(result.manifest.id).toBe('demo-login');
		expect(result.sha256).toMatch(/^[0-9a-f]{64}$/);
	});

	it('与归档通道一致的校验强度', () => {
		expect(() => digestDirectInput({ ...VALID_MANIFEST, grant: ['hack:all'] }, VALID_CODE)).toThrow(/hack:all/);
		expect(() => digestDirectInput(VALID_MANIFEST, '')).toThrow(/为空/);
	});
});
