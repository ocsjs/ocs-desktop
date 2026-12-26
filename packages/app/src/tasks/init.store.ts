// @ts-check

import { app, dialog } from 'electron';
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'fs';
import { OriginalAppStore, StoreData } from '../store';
import defaultsDeep from 'lodash/defaultsDeep';
import { Logger } from '../logger';
import path from 'path';

const logger = Logger('store-init');

/**
 * 初始化配置
 */
export function initStore() {
	const version = StoreData.get().version;
	logger.log('version', version);

	if (typeof version !== 'string') {
		// 首次初始化：保留已有 render（密文/明文），用默认骨架补齐其余字段
		const render = StoreData.get().render ? JSON.parse(JSON.stringify(StoreData.get().render)) : {};
		OriginalAppStore.render = render;
		StoreData.replaceAll(OriginalAppStore);

		logger.log('store', StoreData.get());
	}

	// 统一补齐磁盘静态字段（不再限定版本升级），保证主进程后续直接读 StoreData 时字段完备；
	// defaultsDeep 只补缺不覆盖，render 保持磁盘原密文态，解密与 render 补缺由 store.normalize 负责。
	// 仅在合并结果与当前磁盘内容不一致时落盘，避免每次启动都无意义重写 config.json
	const merged = defaultsDeep({}, StoreData.get(), OriginalAppStore);
	if (JSON.stringify(merged) !== JSON.stringify(StoreData.get())) {
		StoreData.replaceAll(merged);
	}

	// 同步存储版本号为当前应用版本（defaultsDeep 只补缺，否则 version 会停留在旧值）
	StoreData.set('version', app.getVersion());

	/**
	 * 如果浏览器缓存为空，则初始化，如果不为空那就是用户自己设置了
	 */
	if (!StoreData.get().paths.userDataDirsFolder) {
		OriginalAppStore.paths.userDataDirsFolder = path.resolve(app.getPath('userData'), './userDataDirs');
	} else {
		OriginalAppStore.paths.userDataDirsFolder = StoreData.get().paths.userDataDirsFolder;
	}

	/**
	 * 目录可写性保障：自定义目录不可写（如无权限的系统目录）时回退到 userData 下
	 * 默认目录并弹框提示，避免异常穿透启动流程导致软件无法启动。
	 */
	OriginalAppStore.paths.userDataDirsFolder = ensureWritableDir(
		OriginalAppStore.paths.userDataDirsFolder,
		'浏览器缓存',
		path.resolve(app.getPath('userData'), './userDataDirs')
	);
	ensureWritableDir(OriginalAppStore.paths.downloadFolder, '文件下载', OriginalAppStore.paths.downloadFolder);
	ensureWritableDir(OriginalAppStore.paths.extensionsFolder, '拓展', OriginalAppStore.paths.extensionsFolder);

	// 强制更新路径
	StoreData.set('paths', OriginalAppStore.paths);
}

/**
 * 确保目录存在且可写：不可写时回退到 fallback 目录并弹框提示用户。
 * 探测方式：创建后立即删除一个临时文件（mkdirSync 成功不代表可写，如只读挂载/权限变更）。
 *
 * @returns 实际生效的目录路径（保证可写，或已尽力回退）
 */
function ensureWritableDir(targetPath: string, label: string, fallbackPath: string): string {
	try {
		if (!existsSync(targetPath)) {
			mkdirSync(targetPath, { recursive: true });
		}
		const probe = path.join(targetPath, `.ocs-write-test-${Date.now()}`);
		writeFileSync(probe, '');
		rmSync(probe, { force: true });
		return targetPath;
	} catch (e) {
		logger.error(`${label}目录不可写，已回退到默认目录`, { targetPath, error: String(e) });
		// showErrorBox 可在 app ready 前安全调用，专用于启动早期错误上报
		dialog.showErrorBox(
			`${label}目录没有写入权限`,
			`目录：${targetPath}\n\n软件已将该目录重置为默认位置：\n${fallbackPath}\n\n如需自定义，请在「设置-软件路径」中选择当前用户有写入权限的目录（如用户主目录下的文件夹）。`
		);
		try {
			if (!existsSync(fallbackPath)) {
				mkdirSync(fallbackPath, { recursive: true });
			}
		} catch (fallbackError) {
			// userData 默认目录理论上必定可写；兜底防止异常再次穿透启动流程
			logger.error(`${label}默认目录创建失败`, { fallbackPath, error: String(fallbackError) });
		}
		return fallbackPath;
	}
}
