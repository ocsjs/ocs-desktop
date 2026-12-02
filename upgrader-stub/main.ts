/**
 * OCS Desktop 强制升级引导器（upgrader-stub）
 *
 * 背景：旧版本客户端的自动更新为“下载 zip -> 删除 resources/app -> 解压覆盖 -> 重启”，
 * 只能更新 JS 代码，无法升级 exe / 运行时 / 原生模块。自 3.0.0 起更新机制迁移至
 * electron-updater（latest.yml + NSIS 安装包），旧客户端一律由本引导器接管升级。
 *
 * 本版改进：
 * - 下载/代理由项目标准模块 NetUtils 提供（分块并发 + 断点续传 + 重试 + 系统代理/降级直连），
 *   经 esbuild 与 axios 一并内联打包，运行时仍零外部依赖（electron 外置）；
 * - 系统默认弹窗升级为内嵌进度窗口：阶段指示 / 进度条 / 速率 / 错误重试；
 * - 仅在安装确认时保留一次系统弹窗（覆盖安装授权预期）。
 *
 * 兼容性要求：仅使用 Electron 早期即稳定的 API（app/dialog/shell/BrowserWindow/ipcMain），
 * 保证在任意旧版 Electron 运行时上可执行。
 */
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import { spawn } from 'child_process';
import path from 'path';
import { NetUtils } from '../packages/app/src/utils/net';
import { createFramelessDialog } from '../packages/app/src/ui/frameless-dialog';
import type { UpgraderPageState } from '../packages/common/src/types';

/** 更新源目录（与 packages/common/src/constants.ts OCS_UPDATER.feedUrl 一致） */
const UPDATER_BASE_URL = 'https://cdn.ocsjs.com/app/electron-updater/';
const FALLBACK_DOWNLOAD_PAGE = 'https://docs.ocsjs.com';

/** IPC 通道统一前缀（stub 为独立进程，与主项目任何通道天然隔离） */
const IPC = {
	state: 'upgrader:state',
	retry: 'upgrader:retry',
	close: 'upgrader:close',
	openDownloadPage: 'upgrader:open-download-page'
} as const;

/** 页面状态类型与 web 组件共用（@ocs-desktop/common types.ts） */
type PageState = UpgraderPageState;

let win: BrowserWindow | null = null;
let running = false;
let lastProgress: { loaded: number; time: number } | null = null;

function sendState(state: PageState) {
	if (win && !win.isDestroyed()) {
		win.webContents.send(IPC.state, state);
	}
}

function createWindow() {
	// 通用无边框小窗程序：transparency=never（老机器/老显卡兼容优先，不透明由系统绘制边框）
	// 页面为静态三件套（app/public/windows/upgrader，零构建，随 upgrader.zip 分发）；
	// IPC 经同目录 preload.js 暴露 window.ocsUpgrader（sandbox + contextIsolation）
	win = createFramelessDialog({
		title: 'OCS桌面版 - 版本升级引导',
		width: 480,
		height: 320,
		transparency: 'never',
		preload: path.join(__dirname, 'preload.js')
	});
	win.once('ready-to-show', () => win?.show());
	win.loadFile(path.join(__dirname, 'windows', 'upgrader', 'index.html'));
}

/** 拉取 latest.yml 并解析最新版本号与安装包文件名 */
async function resolveLatest(): Promise<{ version: string; file: string }> {
	const res = await NetUtils.get(UPDATER_BASE_URL + 'latest.yml', { timeout: 15 * 1000 });
	const yml = String(res.data);
	const version = (yml.match(/^version:\s*(\S+)/m) || [])[1];
	// files 列表项形如 "  - url: xxx.exe"（带 YAML 列表短横）；兜底取顶层 path 字段
	const file = (yml.match(/^\s*-\s*url:\s*(\S+)/m) || [])[1] || (yml.match(/^path:\s*(\S+)/m) || [])[1];
	if (!version || !file) {
		throw new Error('latest.yml 解析失败（缺少 version/url 字段），返回内容：' + yml.slice(0, 200));
	}
	return { version, file };
}

/** 主流程：解析版本 → 下载 → 安装确认 → 唤起安装器（错误进入界面内错误态，可重试） */
async function run() {
	if (running) return;
	running = true;
	lastProgress = null;
	try {
		sendState({ phase: 'resolve' });
		const { version, file } = await resolveLatest();

		// mac / linux：不提供自动安装，打开安装包/下载页后退出
		if (process.platform === 'darwin') {
			sendState({ phase: 'install', version, message: '正在打开最新版安装包下载页…' });
			await shell.openExternal(UPDATER_BASE_URL + 'ocs-' + version + '-setup-mac-x64.dmg');
			app.quit();
			return;
		}
		if (process.platform !== 'win32') {
			sendState({ phase: 'install', version, message: '正在打开官网下载页…' });
			await shell.openExternal(FALLBACK_DOWNLOAD_PAGE);
			app.quit();
			return;
		}

		sendState({ phase: 'download', version, rate: 0, total: 0, loaded: 0, speed: 0 });
		const dest = path.join(app.getPath('temp'), file);
		// NetUtils.download：分块并发 + 断点续传 + 单块重试 + 系统代理（失效自动降级直连）
		await NetUtils.download(UPDATER_BASE_URL + file, dest, {
			onProgress: (rate, total, loaded) => {
				const now = Date.now();
				let speed = 0;
				if (lastProgress && now > lastProgress.time) {
					speed = Math.max(0, ((loaded - lastProgress.loaded) / (now - lastProgress.time)) * 1000);
				}
				lastProgress = { loaded, time: now };
				sendState({ phase: 'download', version, rate, total, loaded, speed });
			}
		});

		sendState({ phase: 'install', version, message: '下载完成，等待安装确认…' });
		const { response } = await dialog.showMessageBox({
			title: 'OCS桌面版更新程序',
			message:
				`最新安装包（${version}）下载完成，点击「开始安装」。\n` + '安装为覆盖安装，你的浏览器与配置数据不受影响。',
			type: 'warning',
			noLink: true,
			defaultId: 0,
			cancelId: 1,
			buttons: ['开始安装', '取消']
		});
		if (response === 0) {
			spawn(dest, [], { detached: true, stdio: 'ignore' }).unref();
		}
		app.quit();
	} catch (e) {
		sendState({ phase: 'error', message: String(e instanceof Error && e.message ? e.message : e) });
	} finally {
		running = false;
	}
}

app.whenReady().then(() => {
	ipcMain.on(IPC.retry, () => run());
	ipcMain.on(IPC.close, () => app.quit());
	// 底部兜底链接：前往官网手动下载（页面为 sandbox 环境，经 IPC 由主进程打开）
	ipcMain.on(IPC.openDownloadPage, () => shell.openExternal(FALLBACK_DOWNLOAD_PAGE));
	createWindow();
	run();
});

app.on('window-all-closed', () => app.quit());
