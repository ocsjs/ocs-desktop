/**
 * 动态自动化脚本（DAS）安装器（主进程）。
 *
 * 安装来源：文件夹（manifest.json + code.js，直调通道）或 .ocspkg/.zip 压缩包（归档通道），
 * 两通道同强度校验（digestDirectInput / parsePackage 共用 validateManifest）。
 *
 * 安装布局：`<userData>/dynamic-as/<id>/`（原样落盘 manifest.json + code.js + meta.json），
 * 运行时一律从安装目录重新读取代码与清单（不信任渲染层/配置中的副本），完整性 = 整包 sha256 留档。
 * 同 id 重复安装 = 覆盖更新（meta.json 记录新哈希与时间）。
 */
import { app, dialog, BrowserWindow } from 'electron';
import path from 'path';
import fs from 'fs';
import type { DynamicAsManifest } from '@ocs-desktop/common';
import { digestDirectInput, parsePackage } from './package-parser';
import { Logger } from '../../logger';

const logger = Logger('das-installer');

interface InstalledMeta {
	sha256: string;
	installedAt: number;
	/** 安装来源（folder / package） */
	source: 'folder' | 'package';
}

function installRoot(): string {
	return path.join(app.getPath('userData'), 'dynamic-as');
}

function installDir(id: string): string {
	return path.join(installRoot(), id);
}

/** 从文件夹读取并校验（manifest.json + code.js） */
function readFolderInput(folderPath: string): { manifest: DynamicAsManifest; sha256: string; code: string } {
	const manifestPath = path.join(folderPath, 'manifest.json');
	const codePath = path.join(folderPath, 'code.js');
	if (!fs.existsSync(manifestPath)) {
		throw new Error(`文件夹缺少 manifest.json：${folderPath}`);
	}
	if (!fs.existsSync(codePath)) {
		throw new Error(`文件夹缺少 code.js：${folderPath}`);
	}
	const rawManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
	const code = fs.readFileSync(codePath, 'utf-8');
	const { manifest, sha256 } = digestDirectInput(rawManifest, code);
	return { manifest, sha256, code };
}

/** 写入安装目录（覆盖更新）；manifest 落盘为校验后的规范化形态 */
function persist(manifest: DynamicAsManifest, code: string, sha256: string, source: InstalledMeta['source']): void {
	const dir = installDir(manifest.id);
	fs.mkdirSync(dir, { recursive: true });
	fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf-8');
	fs.writeFileSync(path.join(dir, 'code.js'), code, 'utf-8');
	const meta: InstalledMeta = { sha256, installedAt: Date.now(), source };
	fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2), 'utf-8');
	logger.info('DAS 已安装', { id: manifest.id, version: manifest.version, source, sha256: sha256.slice(0, 12) });
}

/** 弹窗选择文件夹或压缩包并安装；用户取消返回 null，解析/校验失败抛错（渲染层展示原因） */
export async function installDynamicAsFromUserPick(
	win?: BrowserWindow
): Promise<{ manifest: DynamicAsManifest; overwritten: boolean } | null> {
	const { canceled, filePaths } = await dialog.showOpenDialog(win ?? BrowserWindow.getAllWindows()[0], {
		title: '添加第三方程序（选择脚本文件夹或 .ocspkg/.zip 压缩包）',
		properties: ['openFile', 'openDirectory'],
		filters: [
			{ name: 'DAS 程序包', extensions: ['ocspkg', 'zip'] },
			{ name: '全部文件', extensions: ['*'] }
		]
	});
	if (canceled || !filePaths[0]) {
		return null;
	}
	const picked = filePaths[0];
	const stat = fs.statSync(picked);

	let manifest: DynamicAsManifest;
	let code: string;
	let sha256: string;
	let source: InstalledMeta['source'];
	if (stat.isDirectory()) {
		const input = readFolderInput(picked);
		({ manifest, code, sha256 } = input);
		source = 'folder';
	} else {
		const parsed = await parsePackage(picked);
		manifest = parsed.manifest;
		code = parsed.code;
		sha256 = parsed.sha256;
		source = 'package';
	}

	const overwritten = fs.existsSync(path.join(installDir(manifest.id), 'manifest.json'));
	persist(manifest, code, sha256, source);
	return { manifest, overwritten };
}

/** 列出全部已安装 DAS（损坏/非法目录跳过并留痕，不阻塞其余程序） */
export function listInstalledDynamicAs(): DynamicAsManifest[] {
	const root = installRoot();
	if (!fs.existsSync(root)) {
		return [];
	}
	const result: DynamicAsManifest[] = [];
	for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
		if (!entry.isDirectory()) continue;
		try {
			const { manifest } = readFolderInput(installDir(entry.name));
			result.push(manifest);
		} catch (e) {
			logger.warn('跳过非法 DAS 安装目录', { id: entry.name, error: String(e) });
		}
	}
	return result;
}

/** 运行时按 id 加载安装目录内的代码与清单（不信任外部传入副本） */
export function loadInstalledDynamicAs(id: string): { manifest: DynamicAsManifest; code: string } {
	// 防路径穿越：id 形态与 manifest 校验同规则（小写字母/数字/短横线）
	if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(id)) {
		throw new Error(`非法 DAS id：${id}`);
	}
	const dir = installDir(id);
	if (!fs.existsSync(path.join(dir, 'manifest.json'))) {
		throw new Error(`第三方程序未安装或已被移除：${id}`);
	}
	const { manifest, code } = readFolderInput(dir);
	return { manifest, code };
}
