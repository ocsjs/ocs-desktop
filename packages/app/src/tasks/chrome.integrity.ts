/**
 * 内置浏览器（Chrome for Testing）文件完整性校验（纯函数模块，无 Electron 依赖，可单测）。
 *
 * 背景：部分杀毒软件会在浏览器初始化后误删/隔离 CfT 目录内的关键文件
 * （resources.pak、icudtl.dat、locales/*.pak 等），导致浏览器界面/内部页面损坏
 * （chrome:// 页面渲染出 loadTimeDataRaw 原始 JS），但 chrome.exe 仍存在，
 * 仅靠「文件存在」无法发现。
 *
 * 校验模式与内置拓展一致（见 extensions/bundled.ts + verify.ts）：
 * - 安装/修复时生成基准清单 .ocs-integrity.json（逐文件 SHA256）；
 * - 启动前快检（文件数 + 总字节）→ 可疑则全量逐文件哈希；
 * - 旧版本安装无基准清单时，降级为关键资源文件存在性检查。
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

/** 基准清单文件名（存放在浏览器目录根部，与 chrome.exe 同级） */
export const CHROME_INTEGRITY_MANIFEST_FILENAME = '.ocs-integrity.json';

export interface ChromeIntegrityManifest {
	version: 1;
	fileCount: number;
	totalBytes: number;
	/** 相对路径（正斜杠）→ 文件内容 SHA256 */
	files: Record<string, string>;
}

/** 让出事件循环，避免主进程在大目录哈希期间长时间阻塞 */
function yieldLoop() {
	return new Promise<void>((resolve) => setImmediate(resolve));
}

/** 递归收集目录内全部文件（跳过清单文件本身；符号链接按目标内容计） */
function collectFiles(dir: string): string[] {
	const results: string[] = [];
	const walk = (current: string) => {
		for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
			const full = path.join(current, entry.name);
			// statSync 跟随符号链接（macOS .app 内 Versions/Current 等软链按真实内容计）
			const stat = fs.statSync(full);
			if (stat.isDirectory()) {
				walk(full);
			} else if (stat.isFile()) {
				if (entry.name === CHROME_INTEGRITY_MANIFEST_FILENAME && current === dir) continue;
				results.push(full);
			}
		}
	};
	walk(dir);
	return results;
}

function toRelative(dir: string, full: string): string {
	return path.relative(dir, full).split(path.sep).join('/');
}

function sha256File(file: string): string {
	return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

/**
 * 生成浏览器目录的完整性基准清单（安装/修复完成后调用一次）。
 * 哈希基准取自「落盘后的真实文件」，此后任何文件被杀软删改均可检出。
 */
export async function generateChromeIntegrityManifest(dir: string): Promise<ChromeIntegrityManifest> {
	const files = collectFiles(dir);
	const manifest: ChromeIntegrityManifest = { version: 1, fileCount: files.length, totalBytes: 0, files: {} };
	let sinceYield = 0;
	for (const full of files) {
		manifest.totalBytes += fs.statSync(full).size;
		manifest.files[toRelative(dir, full)] = sha256File(full);
		if (++sinceYield >= 20) {
			sinceYield = 0;
			await yieldLoop();
		}
	}
	return manifest;
}

/** 生成并写入基准清单（.ocs-integrity.json，原子写入防半截文件） */
export async function writeChromeIntegrityManifest(dir: string): Promise<ChromeIntegrityManifest> {
	const manifest = await generateChromeIntegrityManifest(dir);
	const target = path.join(dir, CHROME_INTEGRITY_MANIFEST_FILENAME);
	const temp = target + '.tmp';
	fs.writeFileSync(temp, JSON.stringify(manifest));
	fs.renameSync(temp, target);
	return manifest;
}

/** 读取基准清单（不存在/解析失败返回 undefined） */
export function readChromeIntegrityManifest(dir: string): ChromeIntegrityManifest | undefined {
	try {
		const raw = JSON.parse(fs.readFileSync(path.join(dir, CHROME_INTEGRITY_MANIFEST_FILENAME), 'utf-8'));
		if (raw && raw.version === 1 && typeof raw.files === 'object' && raw.files) {
			return raw as ChromeIntegrityManifest;
		}
	} catch {}
	return undefined;
}

/** 快检：文件数 + 总字节与基准一致（毫秒级，每次启动浏览器前执行） */
export function quickVerifyChromeIntegrity(dir: string, manifest: ChromeIntegrityManifest): boolean {
	try {
		const files = collectFiles(dir);
		if (files.length !== manifest.fileCount) return false;
		let totalBytes = 0;
		for (const full of files) {
			totalBytes += fs.statSync(full).size;
		}
		return totalBytes === manifest.totalBytes;
	} catch {
		return false;
	}
}

/**
 * 全量校验：逐文件 SHA256 比对基准清单。
 * @returns 通过返回 null；不通过返回损坏详情（缺失/被篡改的示例文件）
 */
export async function fullVerifyChromeIntegrity(
	dir: string,
	manifest: ChromeIntegrityManifest
): Promise<string | null> {
	const missing: string[] = [];
	const mismatched: string[] = [];
	let sinceYield = 0;
	for (const [rel, expected] of Object.entries(manifest.files)) {
		const full = path.join(dir, ...rel.split('/'));
		if (!fs.existsSync(full)) {
			missing.push(rel);
		} else if (sha256File(full) !== expected) {
			mismatched.push(rel);
		}
		if (++sinceYield >= 20) {
			sinceYield = 0;
			await yieldLoop();
		}
	}
	if (missing.length === 0 && mismatched.length === 0) return null;
	const parts: string[] = [];
	if (missing.length) {
		parts.push(`缺失 ${missing.length} 个文件（如 ${missing.slice(0, 3).join('、')}）`);
	}
	if (mismatched.length) {
		parts.push(`${mismatched.length} 个文件被篡改（如 ${mismatched.slice(0, 3).join('、')}）`);
	}
	return parts.join('；');
}

/**
 * 旧版本安装的降级检查（无基准清单）：关键资源文件存在性。
 * 仅校验各平台布局中确定存在的资源文件，宁可漏判不可误判
 * （误判会导致用户被反复引导重装浏览器）。
 */
export function missingChromeKeyFiles(chromeDir: string, executablePath: string): string[] {
	const missing: string[] = [];
	if (process.platform === 'darwin') {
		// .app 结构：Contents/Frameworks 必须存在（含全部动态库与资源）
		const frameworks = path.join(path.dirname(executablePath), '..', 'Frameworks');
		if (!fs.existsSync(frameworks)) missing.push('Contents/Frameworks');
		return missing;
	}
	// win32 / linux：扁平布局，资源文件与可执行文件同目录
	for (const name of ['icudtl.dat', 'resources.pak']) {
		if (!fs.existsSync(path.join(chromeDir, name))) missing.push(name);
	}
	// 界面语言资源：locales 目录至少存在一个 .pak（全删则界面必损坏）
	try {
		const locales = fs.readdirSync(path.join(chromeDir, 'locales')).filter((f) => f.endsWith('.pak'));
		if (locales.length === 0) missing.push('locales/*.pak');
	} catch {
		missing.push('locales/');
	}
	return missing;
}
