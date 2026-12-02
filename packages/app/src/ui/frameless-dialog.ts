import { BrowserWindow } from 'electron';
import os from 'os';

/** 背景透明策略：auto=按系统版本自适应（默认）；always=强制透明；never=强制不透明 */
export type FramelessTransparency = 'auto' | 'always' | 'never';

/** 是否为 Windows 11+（build 22000 起支持无边框窗口原生圆角） */
function isWindows11OrLater(): boolean {
	if (process.platform !== 'win32') return false;
	const parts = os
		.release()
		.split('.')
		.map((n) => parseInt(n, 10));
	return (parts[0] || 0) >= 10 && (parts[2] || 0) >= 22000;
}

/** 是否走「原生圆角 + 不透明」形态（Win11+/macOS 由系统绘制阴影与边框） */
function isNativeRounded(): boolean {
	return process.platform === 'darwin' || isWindows11OrLater();
}

export interface FramelessDialogOptions {
	width: number;
	height: number;
	title?: string;
	/** 背景透明策略，默认 auto */
	transparency?: FramelessTransparency;
	/** 默认 true */
	alwaysOnTop?: boolean;
	preload?: string;
	/** 默认 false（contextIsolation+sandbox）；stub 等纯本地页面可置 true 免 preload */
	nodeIntegration?: boolean;
	/** 不透明时的页面背景色（透明模式忽略） */
	backgroundColor?: string;
}

/**
 * 创建无边框小窗程序（初始化窗口/升级引导窗等通用）：
 * - 通用关闭按钮、窗口拖拽（标题栏）、卡片外壳由 dialog-shell 提供；
 * - 背景透明/边框按系统版本自适应：Win11+/macOS 原生圆角不透明（系统阴影），
 *   Win10/Linux 透明 + CSS 圆角阴影（roundedCorners 在低版本 Electron/Linux 上被静默忽略）。
 */
export function createFramelessDialog(opts: FramelessDialogOptions): BrowserWindow {
	const transparent = !isDialogOpaque(opts.transparency);
	const win = new BrowserWindow({
		title: opts.title,
		width: opts.width,
		height: opts.height,
		center: true,
		frame: false,
		roundedCorners: true,
		transparent,
		backgroundColor: transparent ? undefined : opts.backgroundColor || '#f2f3f5',
		hasShadow: !transparent,
		resizable: false,
		minimizable: false,
		maximizable: false,
		fullscreenable: false,
		skipTaskbar: true,
		alwaysOnTop: opts.alwaysOnTop ?? true,
		show: false,
		webPreferences: {
			zoomFactor: 1,
			spellcheck: false,
			webSecurity: true,
			preload: opts.preload,
			nodeIntegration: opts.nodeIntegration ?? false,
			contextIsolation: !opts.nodeIntegration,
			sandbox: !opts.nodeIntegration
		}
	});

	// F12 / Ctrl+Shift+I 打开/关闭开发者工具（无边框无菜单窗口的调试入口）；
	// 小窗尺寸有限，DevTools 以独立窗口打开（detach）避免挤压页面
	win.webContents.on('before-input-event', (_event, input) => {
		if (input.type !== 'keyDown') return;
		if (input.key === 'F12' || (input.control && input.shift && input.key.toLowerCase() === 'i')) {
			if (win.webContents.isDevToolsOpened()) {
				win.webContents.closeDevTools();
			} else {
				win.webContents.openDevTools({ mode: 'detach' });
			}
		}
	});

	return win;
}

/**
 * 外壳页面是否应使用不透明布局（卡片填满窗口、无 CSS 阴影边距），
 * 与 createFramelessDialog 的窗口形态判定保持一致（页面端按此加 body.opaque）。
 */
export function isDialogOpaque(transparency: FramelessTransparency = 'auto'): boolean {
	if (transparency === 'always') return false;
	if (transparency === 'never') return true;
	return isNativeRounded();
}
