import { app } from 'electron';
import fs from 'fs';
import path from 'path';
import defaultsDeep from 'lodash/defaultsDeep';
import { createDefaultRender } from '@ocs-desktop/common';
import type { AppStore } from '@ocs-desktop/common';
import { getDecryptedRenderData } from '../crypto';
import { OriginalAppStore } from '../store';
import { Logger } from '../logger';

const logger = Logger('store-normalize');

/**
 * 历史配置迁移（从渲染层 initStore 迁入主进程，保证两端读取行为一致）：
 * 1. 旧版 screenshotQuality 语义为帧率，拆分为 screenshotFramerate + screenshotQuality
 * 2. 旧版 theme.dark(boolean) -> theme.mode('light'|'dark'|'auto')
 */
function migrateRender(render: Record<string, any>) {
	const oldBrowser = render?.setting?.browser;
	if (oldBrowser && !('screenshotFramerate' in oldBrowser) && 'screenshotQuality' in oldBrowser) {
		oldBrowser.screenshotFramerate = oldBrowser.screenshotQuality;
		oldBrowser.screenshotQuality = 'medium';
	}
	const theme = render?.setting?.theme as { dark?: boolean; mode?: 'light' | 'dark' | 'auto' } | undefined;
	if (theme && theme.dark !== undefined) {
		theme.mode = theme.dark ? 'dark' : 'auto';
		delete theme.dark;
	}
}

/**
 * 解密失败时备份原始 render 密文到 userData（时间戳命名，多次失败保留多份）。
 * 非空密文解出空对象即判定为解密失败（跨机器密文/数据损坏）：
 * 若放任渲染端以默认配置回写，将永久覆盖用户浏览器/脚本数据，必须先落一份原始密文供人工恢复。
 */
function backupCiphertextOnDecryptFailure(rawRender: unknown) {
	if (typeof rawRender !== 'string' || rawRender.trim() === '') return;
	try {
		const file = path.join(app.getPath('userData'), `render-decrypt-backup-${Date.now()}.txt`);
		fs.writeFileSync(file, rawRender, 'utf-8');
		logger.error('渲染进程数据解密失败，已备份原始密文供人工恢复', { backup: file });
	} catch (e) {
		logger.error('备份渲染进程密文失败', e);
	}
}

/**
 * 将任意形态的 store（磁盘密文态 / 渲染端明文态 / 旧版缺字段配置）规范化为完整明文的 AppStore。
 *
 * - 顶层字段：defaultsDeep 合并 DEFAULT_APP_STORE + 运行时路径（name/version/paths）
 * - render：主进程解密（或原样取明文对象）→ 历史迁移 → DEFAULT_RENDER 补缺
 * - 解密失败：先备份原始密文（防数据丢失），再回退默认设置
 * - 纯函数：不写回 StoreData，磁盘加密态保持不变；调用方按需加密落盘
 */
export function normalizeStore(raw: any): AppStore {
	const base = defaultsDeep({}, raw, OriginalAppStore);
	let render: any;
	let decryptFailed = false;
	try {
		render = getDecryptedRenderData(base.render);
	} catch (e) {
		logger.error('渲染进程数据解密失败，已重置为默认设置', e);
		decryptFailed = true;
		render = {};
	}
	if (!render || typeof render !== 'object' || Array.isArray(render)) {
		render = {};
	}
	// 非空密文却解出空对象 → 解密失败，先备份原始密文再回退默认设置
	if (
		decryptFailed ||
		(typeof base.render === 'string' && base.render.trim() !== '' && Object.keys(render).length === 0)
	) {
		backupCiphertextOnDecryptFailure(base.render);
	}
	migrateRender(render);
	return { ...base, render: defaultsDeep({}, render, createDefaultRender()) };
}
