// @ts-check
import { LoggerCore } from '@ocs-desktop/common';
import { app } from 'electron';
import path from 'path';

let cachedLogsPath = '';

/**
 * 安全获取日志目录（issue #105）。
 * Windows 上若未显式设置 logs 路径，app.getPath('logs') 可能抛出 "Failed to get 'logs' path"，
 * 而 Logger 在模块加载阶段（app.whenReady 之前）即被各模块顶层调用，
 * 抛错会导致主进程在创建任何窗口之前崩溃（双击无反应）。
 * 依次尝试：直接获取 → 显式 setAppLogsPath 后重试 → 回退到 userData/logs（LoggerCore 写日志时会自动建目录）。
 */
export function getLogsPath(): string {
	if (!cachedLogsPath) {
		try {
			cachedLogsPath = app.getPath('logs');
		} catch {
			try {
				app.setAppLogsPath();
				cachedLogsPath = app.getPath('logs');
			} catch {
				cachedLogsPath = path.join(app.getPath('userData'), 'logs');
			}
		}
	}
	return cachedLogsPath;
}

export function Logger(...name: any[]) {
	return new LoggerCore(getLogsPath(), true, ...name);
}
