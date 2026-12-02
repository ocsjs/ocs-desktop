/**
 * 升级引导窗（upgrader-stub）的专用 preload。
 *
 * 仅暴露 3 个窄接口（状态订阅/重试/关闭），sandbox + contextIsolation 下
 * 页面无任何网络与 Node 能力。通道前缀 upgrader:*，与主项目任何通道无交集
 * （stub 本身也是独立进程，天然隔离）。
 *
 * 同一源码双路分发：
 * - 应用内：electron-vite 构建至 out/preload/upgrader.js
 * - upgrader-stub：esbuild 打包至 dist/app/preload.js，随 upgrader.zip 分发
 */
import { contextBridge, ipcRenderer } from 'electron';
import type { UpgraderPageState } from '@ocs-desktop/common';

contextBridge.exposeInMainWorld('ocsUpgrader', {
	/** 订阅升级状态推送（返回取消订阅函数） */
	onState: (callback: (state: UpgraderPageState) => void) => {
		const listener = (_e: unknown, state: UpgraderPageState) => callback(state);
		ipcRenderer.on('upgrader:state', listener);
		return () => ipcRenderer.removeListener('upgrader:state', listener);
	},
	/** 重试（解析/下载失败后重新走全流程，下载部分断点续传） */
	retry: () => ipcRenderer.send('upgrader:retry'),
	/** 取消升级并退出 */
	close: () => ipcRenderer.send('upgrader:close'),
	/** 前往官网手动下载（底部兜底链接） */
	openDownloadPage: () => ipcRenderer.send('upgrader:open-download-page')
});
