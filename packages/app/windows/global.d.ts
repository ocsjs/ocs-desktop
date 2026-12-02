/* eslint-disable no-unused-vars */
/**
 * 小窗页面的 window 扩展类型声明（供本目录 jsconfig 的 checkJs 使用）。
 * 实现见 packages/app/src/preload/loading.ts 与 preload/upgrader.ts。
 * （declare global 的接口扩展会被 no-unused-vars 误判，本文件整体豁免）
 */
import type { InitStatusState, UpgraderPageState } from '@ocs-desktop/common';

declare global {
	interface Window {
		/** 初始化窗口 IPC API（通道 ocs-init:*） */
		ocsInit?: {
			getStatus: () => Promise<InitStatusState>;
			onStatus: (callback: (state: InitStatusState) => void) => () => void;
			close: () => void;
			switchSource: () => void;
			forceQuit: () => void;
		};
		/** 升级引导窗 IPC API（通道 upgrader:*） */
		ocsUpgrader?: {
			onState: (callback: (state: UpgraderPageState) => void) => () => void;
			retry: () => void;
			close: () => void;
			openDownloadPage: () => void;
		};
	}
}

export {};
