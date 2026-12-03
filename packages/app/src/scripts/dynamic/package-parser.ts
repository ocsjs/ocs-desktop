/**
 * .ocspkg 动态自动化脚本（DAS）包解析器（PackageParser）。
 *
 * 安全约束：全程只读 ZIP 归档条目 + JSON.parse，零代码执行。
 * 安装目录原样存放 .ocspkg（不解压），完整性 = 整包 sha256。
 *
 * 设计见 .codebuddy/plans/dynamic-script-security-model.md §5。
 */
import AdmZip from 'adm-zip';
import crypto from 'crypto';
import fs from 'fs';
import { validateManifest, type DynamicAsManifest } from '@ocs-desktop/common';

/** 包体积上限（防异常大包撑爆内存） */
const MAX_PACKAGE_SIZE = 8 * 1024 * 1024;
/** 归档内必填条目 */
const ENTRY_MANIFEST = 'manifest.json';
const ENTRY_CODE = 'code.js';

export interface ParsedPackage {
	manifest: DynamicAsManifest;
	/** code.js 源码文本 */
	code: string;
	/** 整包 sha256（hex） */
	sha256: string;
	/** 可选说明文档（安装确认页展示） */
	readme?: string;
}

export class PackageParseError extends Error {
	readonly reasons: string[];
	constructor(reasons: string[]) {
		super('ocspkg 解析失败: ' + reasons.join('；'));
		this.name = 'PackageParseError';
		this.reasons = reasons;
	}
}

/**
 * 解析 .ocspkg 脚本包（零代码执行）。
 * @throws PackageParseError
 */
export async function parsePackage(pkgPath: string): Promise<ParsedPackage> {
	const errors: string[] = [];

	const stat = await fs.promises.stat(pkgPath).catch(() => undefined);
	if (!stat) {
		throw new PackageParseError(['文件不存在: ' + pkgPath]);
	}
	if (stat.size > MAX_PACKAGE_SIZE) {
		throw new PackageParseError([
			`包体积超限（${(stat.size / 1024 / 1024).toFixed(1)}MB > ${MAX_PACKAGE_SIZE / 1024 / 1024}MB）`
		]);
	}

	const buffer = await fs.promises.readFile(pkgPath);
	const sha256 = crypto.createHash('sha256').update(new Uint8Array(buffer)).digest('hex');

	let zip: AdmZip;
	try {
		zip = new AdmZip(buffer);
	} catch {
		throw new PackageParseError(['不是合法的 ZIP 归档（.ocspkg 格式错误）']);
	}

	// manifest.json（必填）
	const manifestEntry = zip.getEntry(ENTRY_MANIFEST);
	if (!manifestEntry) {
		errors.push(`缺少必填条目 ${ENTRY_MANIFEST}`);
	}
	// code.js（必填）
	const codeEntry = zip.getEntry(ENTRY_CODE);
	if (!codeEntry) {
		errors.push(`缺少必填条目 ${ENTRY_CODE}`);
	}
	if (errors.length) {
		throw new PackageParseError(errors);
	}

	let rawManifest: unknown;
	try {
		rawManifest = JSON.parse(manifestEntry!.getData().toString('utf-8'));
	} catch (e) {
		throw new PackageParseError(['manifest.json 不是合法 JSON: ' + String(e instanceof Error ? e.message : e)]);
	}

	const validation = validateManifest(rawManifest);
	if (!validation.ok) {
		throw new PackageParseError(validation.errors);
	}

	const code = codeEntry!.getData().toString('utf-8');
	if (!code.trim()) {
		throw new PackageParseError(['code.js 内容为空']);
	}

	// README.md（可选）
	const readmeEntry = zip.getEntry('README.md');
	const readme = readmeEntry ? readmeEntry.getData().toString('utf-8') : undefined;

	return { manifest: validation.manifest, code, sha256, readme };
}

/**
 * 直调输入的规范化校验与哈希（direct 通道与归档通道安全语义一致）。
 * inline 哈希 = manifest 规范化 JSON + code 的内容哈希。
 */
export function digestDirectInput(manifest: unknown, code: string): { manifest: DynamicAsManifest; sha256: string } {
	if (!code.trim()) {
		throw new PackageParseError(['code 内容为空']);
	}
	const validation = validateManifest(manifest);
	if (!validation.ok) {
		throw new PackageParseError(validation.errors);
	}
	const sha256 = crypto
		.createHash('sha256')
		.update(JSON.stringify(validation.manifest) + '\n' + code, 'utf-8')
		.digest('hex');
	return { manifest: validation.manifest, sha256 };
}
