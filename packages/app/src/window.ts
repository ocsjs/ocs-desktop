// @ts-check
import { app, BrowserWindow, nativeImage, shell } from 'electron';
import path from 'path';
import fs from 'fs';
import { createFramelessDialog } from './ui/frameless-dialog';

/**
 * 窗口图标路径：
 * Linux 对 .ico 支持差（任务栏/dock 缩放锯齿），使用 256px PNG；
 * Windows 使用 .ico；macOS 窗口图标由系统 Dock/包内 icns 负责。
 */
function windowIconPath() {
	return process.platform === 'linux' ? path.resolve('./public/icons/256.png') : path.resolve('./public/favicon.ico');
}

export function createWindow() {
	if (process.platform === 'darwin' && !app.isPackaged) {
		// 开发模式下 macOS Dock 默认显示 Electron 图标，替换为应用图标
		app.dock?.setIcon(nativeImage.createFromPath(path.resolve('./public/icons/512.png')));
	}

	const win = new BrowserWindow({
		title: 'ocs',
		icon: windowIconPath(),
		minWidth: 700,
		minHeight: 400,
		width: 900,
		height: 600,
		center: true,
		hasShadow: true,
		autoHideMenuBar: true,
		titleBarStyle: 'hidden',
		titleBarOverlay: {
			color: 'white',
			symbolColor: 'black',
			// 显式指定覆盖层高度（与渲染端 --title-height 一致），
			// 否则 Linux 下系统控制按钮（最小化/最大化/关闭）默认高度偏小，渲染位置太靠上
			height: 32
		},
		frame: false,
		// Electron 43 起 roundedCorners 支持 Linux：支持 CSD 的桌面环境（GNOME/mutter）
		// 下无边框窗口获得原生圆角；阴影与焦点区分由系统合成器绘制，
		// 取代此前「透明窗口 + CSS 阴影」方案（弹窗溢出/按钮错位/无焦点区分等缺陷）。
		// 无合成器的 WM（如 i3）下退化为直角无阴影，可接受。
		roundedCorners: true,
		show: false,
		webPreferences: {
			zoomFactor: 1,
			// 关闭拼写矫正
			spellcheck: false,
			webSecurity: true,
			// 阶段 C 安全基线：preload + contextIsolation + sandbox，
			// 渲染进程仅可访问 window.ocs 白名单 API（见 src/preload/index.ts）
			preload: path.join(__dirname, '../preload/index.js'),
			nodeIntegration: false,
			contextIsolation: true,
			sandbox: true
		}
	});

	win.webContents.on('will-navigate', (event, url) => {
		// 允许应用内部导航（开发服务器或本地文件），避免 Vite 热更新整页刷新时打开浏览器
		if (url.startsWith('http://localhost') || url.startsWith('file://')) {
			return;
		}
		event.preventDefault();
		shell.openExternal(url);
	});

	win.webContents.setWindowOpenHandler((detail) => {
		shell.openExternal(detail.url);
		return {
			action: 'deny'
		};
	});

	return win;
}

/**
 * 创建应用启动初始化期间的闪屏窗口。
 *
 * 仅在内置 Chrome 需要解压（首次运行）时由 initChrome 创建并显示。
 * 页面为 public/windows/loading 静态三件套（html/css/js，零构建，dev/packaged 路径一致）；
 * 窗口形态由通用无边框小窗工厂提供（transparency=always：页面为透明背景 + CSS 卡片阴影设计）。
 * 状态经 IPC 推送（preload 暴露 window.ocsInit，通道 ocs-init:*），无网络能力。
 */
export function createLoadingWindow(): BrowserWindow {
	const win = createFramelessDialog({
		title: 'OCS桌面版 - 初始化',
		width: 480,
		height: 520,
		transparency: 'always',
		preload: path.join(__dirname, '../preload/loading.js')
	});

	// windows/ 经 electron-builder 原样打包（files 含 windows），
	// 主候选覆盖 dev 与打包；path.resolve 兜底覆盖构建产物直跑（getAppPath=out/main）
	const candidates = [
		path.join(app.getAppPath(), 'windows', 'loading', 'index.html'),
		path.resolve('./windows/loading/index.html')
	];
	win.loadFile(candidates.find((p) => fs.existsSync(p)) ?? candidates[0]);

	return win;
}
