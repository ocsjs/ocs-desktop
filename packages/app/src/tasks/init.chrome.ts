import { app, BrowserWindow, dialog } from 'electron';
import path from 'path';
import fs from 'fs';
import { sleep, unzip, moveDirWithRetry, isDevMode } from '../utils';
import { Logger } from '../logger';
import { glob } from 'glob';
import { BUILTIN_CHROME_FILENAME, getBuiltinChromeRoot, getBuiltinChromeRuntimePath } from '@ocs-desktop/common/node';
import { StoreData } from '../store';
import { createLoadingWindow } from '../window';
import {
	setInitStatus,
	updateInitLogText,
	setInitLoadingWindow,
	setInitCanSwitchToCdn,
	setInitSwitchSourceHandler
} from './init.status';
import { isDownloadAborted } from '../utils/net/download';
import { downloadBuiltinChromeZip } from './chrome.downloader';
import {
	writeChromeIntegrityManifest,
	readChromeIntegrityManifest,
	quickVerifyChromeIntegrity,
	fullVerifyChromeIntegrity,
	missingChromeKeyFiles
} from './chrome.integrity';
import type { BuiltinChromeInstallProgress, ChromeIntegrityResult } from '@ocs-desktop/common';

const logger = Logger('chrome-init');

/** 兼容旧引用：类型定义已上移至 @ocs-desktop/common types.ts（跨进程事件契约） */
export type { BuiltinChromeInstallProgress };

/**
 * 解压内置浏览器压缩包并完成配置（移动、chmod、旧路径迁移）。
 * initChrome 与远程 installBuiltinChrome 共用此逻辑。
 *
 * @returns 安装完成后的浏览器可执行文件路径
 */
async function extractAndConfigureBuiltinChrome(
	chromeZipPath: string,
	onProgress?: (p: BuiltinChromeInstallProgress) => void
): Promise<string> {
	const chromeRuntimePath = path.join(app.getPath('userData'), 'bin', 'chrome');
	const chromeTempPath = path.join(chromeRuntimePath, 'chrome_temp');
	const chromeFinalPath = getBuiltinChromeRuntimePath();

	onProgress?.({ phase: 'extract', message: '正在解压内置浏览器...' });
	fs.rmSync(chromeTempPath, { recursive: true, force: true });
	// 统一解压管线：暂存解压（恢复软链/执行位）→ 原子换入，失败不污染旧目录
	await unzip(chromeZipPath, chromeTempPath);

	onProgress?.({ phase: 'extract', message: '正在查找浏览器可执行文件...' });
	// darwin 下需匹配 .app 目录（而非可执行文件本身），其余平台匹配可执行文件名
	const searchPattern =
		process.platform === 'darwin' ? '**/*/' + 'Google Chrome for Testing.app' : '**/*/' + BUILTIN_CHROME_FILENAME;
	const chrome_file = await glob(searchPattern, {
		nodir: process.platform !== 'darwin',
		absolute: true,
		cwd: chromeTempPath
	});
	logger.log('chrome_file', chrome_file);
	if (!chrome_file || chrome_file.length === 0) {
		throw new Error('浏览器压缩包数据错误');
	}

	onProgress?.({ phase: 'extract', message: '正在移动浏览器文件...' });
	// 已存在旧目录时先移除，避免 rename 冲突
	fs.rmSync(path.join(chromeRuntimePath, 'chrome'), { recursive: true, force: true });
	// Windows 下杀毒软件实时扫描刚解压的目录会瞬时拒绝 rename（EPERM），
	// 普通用户因此初始化失败、管理员权限却能成功；重试 + 复制兜底规避提权要求
	await moveDirWithRetry(path.dirname(chrome_file[0]), path.join(chromeRuntimePath, 'chrome'));

	fs.rmSync(chromeTempPath, { recursive: true, force: true });
	// 解压完成后删除 userData 下的压缩包副本以释放磁盘（resources 下的只读压缩包不受影响）
	fs.rmSync(path.join(chromeRuntimePath, 'chrome.zip'), { force: true });

	onProgress?.({ phase: 'configure', message: '正在配置浏览器环境...' });
	ensureChromeExecutablePermission(chromeFinalPath);
	migrateLegacyBuiltinBrowserPath(chromeFinalPath);

	// 生成完整性基准清单（逐文件 SHA256）：此后杀软删改浏览器文件均可被启动前校验检出。
	// 清单写失败不阻断安装（降级为关键文件存在性检查）
	try {
		onProgress?.({ phase: 'configure', message: '正在生成浏览器文件校验清单...' });
		await writeChromeIntegrityManifest(path.join(chromeRuntimePath, 'chrome'));
	} catch (e) {
		logger.warn('生成浏览器完整性基准清单失败（将降级为关键文件检查）：' + String(e));
	}

	return chromeFinalPath;
}

/**
 * 下载并安装内置浏览器（供前端「环境修复」复用，不重启应用）。
 * 本地压缩包优先（resources 旧版完整包 / userData 残留），缺失时多源降级下载 + SHA256 校验。
 *
 * @returns 安装完成后的浏览器可执行文件路径
 */
export async function installBuiltinChrome(onProgress?: (p: BuiltinChromeInstallProgress) => void): Promise<string> {
	const chromeFinalPath = getBuiltinChromeRuntimePath();
	if (fs.existsSync(chromeFinalPath)) {
		ensureChromeExecutablePermission(chromeFinalPath);
		migrateLegacyBuiltinBrowserPath(chromeFinalPath);
		return chromeFinalPath;
	}

	const chromeResourcePath = getBuiltinChromeRoot();
	const chromeRuntimePath = path.join(app.getPath('userData'), 'bin', 'chrome');
	fs.mkdirSync(chromeRuntimePath, { recursive: true });

	let chromeZipPath = [path.join(chromeResourcePath, 'chrome.zip'), path.join(chromeRuntimePath, 'chrome.zip')].find(
		(p) => fs.existsSync(p)
	);

	if (!chromeZipPath) {
		chromeZipPath = path.join(chromeRuntimePath, 'chrome.zip');
		await downloadBuiltinChromeZip(chromeZipPath, (progress) => {
			onProgress?.({
				phase: 'download',
				sourceName: progress.sourceName,
				sourceIndex: progress.sourceIndex,
				sourceCount: progress.sourceCount,
				rate: progress.rate,
				message:
					`正在下载内置浏览器（${progress.sourceName}，` +
					`第 ${progress.sourceIndex}/${progress.sourceCount} 个下载源）... ${progress.rate}%`
			});
		});
	}

	return extractAndConfigureBuiltinChrome(chromeZipPath, onProgress);
}

/**
 * 内置浏览器文件完整性检查（启动浏览器前调用）。
 * 检测杀毒软件误删/隔离导致的浏览器损坏（chrome.exe 仍在但资源文件缺失/被篡改）。
 *
 * 校验策略（与内置拓展一致）：有基准清单时 快检（文件数+总字节）→ 可疑全量哈希；
 * 旧版本安装无基准清单时降级为关键资源文件存在性检查。
 */
export async function checkBuiltinChromeIntegrity(): Promise<ChromeIntegrityResult> {
	try {
		const chromeDir = path.join(app.getPath('userData'), 'bin', 'chrome', 'chrome');
		const executablePath = getBuiltinChromeRuntimePath();
		if (!fs.existsSync(executablePath)) {
			return { status: 'missing', hasManifest: false };
		}

		const manifest = readChromeIntegrityManifest(chromeDir);
		if (manifest) {
			if (quickVerifyChromeIntegrity(chromeDir, manifest)) {
				return { status: 'ok', hasManifest: true };
			}
			// 快检可疑：全量哈希确认并给出损坏详情
			const detail = await fullVerifyChromeIntegrity(chromeDir, manifest);
			return detail ? { status: 'corrupted', hasManifest: true, detail } : { status: 'ok', hasManifest: true };
		}

		// 旧版本安装（无基准清单）：关键资源文件存在性降级检查
		const missing = missingChromeKeyFiles(chromeDir, executablePath);
		return missing.length
			? { status: 'corrupted', hasManifest: false, detail: `关键文件缺失：${missing.join('、')}` }
			: { status: 'ok', hasManifest: false };
	} catch (e) {
		// 校验自身异常不阻断启动（按完整处理，启动失败另有错误提示链路）
		logger.error('内置浏览器完整性检查异常：', e);
		return { status: 'ok', hasManifest: false };
	}
}

/** 并发去重：多次触发修复共享同一 in-flight Promise */
let repairInflight: Promise<string> | null = null;

/**
 * 修复损坏的内置浏览器：删除被破坏的文件（含半截压缩包/临时目录），
 * 重新走「本地压缩包优先 / 多源下载 + SHA256 校验 → 解压 → 生成基准清单」完整安装链路。
 *
 * @returns 修复完成后的浏览器可执行文件路径
 */
export function repairBuiltinChrome(onProgress?: (p: BuiltinChromeInstallProgress) => void): Promise<string> {
	if (repairInflight) return repairInflight;
	repairInflight = (async () => {
		const chromeRuntimePath = path.join(app.getPath('userData'), 'bin', 'chrome');
		const chromeDir = path.join(chromeRuntimePath, 'chrome');

		onProgress?.({ phase: 'configure', message: '正在删除损坏的内置浏览器文件...' });
		// 运行中的浏览器/杀软扫描可能占用文件句柄（Windows EPERM/EBUSY），渐进退避重试
		let lastErr: unknown;
		for (const wait of [0, 1000, 2000, 3000]) {
			if (wait) await sleep(wait);
			try {
				fs.rmSync(chromeDir, { recursive: true, force: true });
				lastErr = undefined;
				break;
			} catch (e) {
				lastErr = e;
			}
		}
		if (lastErr) {
			throw new Error(
				'删除损坏的浏览器目录失败，可能被正在运行的浏览器或杀毒软件占用。请关闭所有浏览器窗口后重试。\n' +
					String(lastErr)
			);
		}

		// 清理可能已被破坏/下载中断的压缩包与解压暂存，确保重新走完整下载/解压链路
		fs.rmSync(path.join(chromeRuntimePath, 'chrome.zip'), { force: true });
		fs.rmSync(path.join(chromeRuntimePath, 'chrome.zip.downloading'), { force: true });
		fs.rmSync(path.join(chromeRuntimePath, 'chrome_temp'), { recursive: true, force: true });

		return await installBuiltinChrome(onProgress);
	})().finally(() => {
		repairInflight = null;
	});
	return repairInflight;
}

export async function initChrome(_win: BrowserWindow): Promise<boolean> {
	try {
		// chrome.zip 来源：打包模式 resources/bin/chrome（旧版完整包），开发模式 项目根 bin/chrome/<platform>-<arch>
		const chromeResourcePath = getBuiltinChromeRoot();
		// 解压目标：userData 下可写目录（AppImage 的 /tmp/.mount_* 只读，无法直接写入）
		const chromeRuntimePath = path.join(app.getPath('userData'), 'bin', 'chrome');

		const chromeFinalPath = getBuiltinChromeRuntimePath();
		if (fs.existsSync(chromeFinalPath)) {
			ensureChromeExecutablePermission(chromeFinalPath);
			migrateLegacyBuiltinBrowserPath(chromeFinalPath);
			logger.log(`内置浏览器已存在，无需初始化`);
			return false;
		}

		fs.mkdirSync(chromeRuntimePath, { recursive: true });

		// 仅在需要解压/下载时才创建并显示透明 loading 闪屏窗口，进度经 IPC（ocs-init:*）推送
		let loadingWin = createLoadingWindow();
		loadingWin.once('ready-to-show', () => loadingWin.show());
		// 注册窗口引用：loading 页内关闭按钮经 ocs-init:close 通道关闭窗口（无边框无系统按钮）
		setInitLoadingWindow(loadingWin);
		setInitStatus({ status: 'loading', message: '正在准备初始化环境...' });
		try {
			// 本地压缩包优先：resources（旧版完整包/开发模式）→ userData（上次下载完成但解压中断的残留，下载时已通过校验）
			let chromeZipPath = [
				path.join(chromeResourcePath, 'chrome.zip'),
				path.join(chromeRuntimePath, 'chrome.zip')
			].find((p) => fs.existsSync(p));

			// 精简版安装包不再内置浏览器压缩包：本地不存在时从远程下载源拉取（三级源自动降级 + SHA256 校验）
			if (!chromeZipPath) {
				chromeZipPath = path.join(chromeRuntimePath, 'chrome.zip');
				setInitStatus({ status: 'loading', message: '正在下载内置浏览器...' });

				// 高速下载源切换：非 CDN 源（镜像/谷歌官方，可能限流）下载超过 1 分钟未完成时，
				// loading 页显示「切换为高速下载」按钮；点击后经 ocs-init:switch-source 中断当前
				// 下载（DownloadAbortedError），仅用 OCS CDN 源重新下载
				let aborter = new AbortController();
				let cdnSwitchRequested = false;
				let downloadStartedAt = 0;
				let cdnOffered = false;
				setInitSwitchSourceHandler(() => {
					cdnSwitchRequested = true;
					setInitCanSwitchToCdn(false);
					setInitStatus({ status: 'loading', message: '已切换为高速下载源，正在重新下载...' });
					aborter.abort();
				});
				try {
					while (true) {
						try {
							await downloadBuiltinChromeZip(
								chromeZipPath,
								(progress) => {
									if (!downloadStartedAt) downloadStartedAt = Date.now();
									updateInitLogText(
										`正在下载内置浏览器（${progress.sourceName}，` +
											`第 ${progress.sourceIndex}/${progress.sourceCount} 个下载源）... ${progress.rate}%`
									);
									// 非 CDN 源超过 1 分钟未完成：提示可切换高速下载（只提示一次）
									if (
										!cdnOffered &&
										!cdnSwitchRequested &&
										progress.sourceType !== 'ocs-cdn' &&
										Date.now() - downloadStartedAt > 60 * 1000
									) {
										cdnOffered = true;
										setInitCanSwitchToCdn(true);
									}
								},
								{ signal: aborter.signal, sourceTypes: cdnSwitchRequested ? ['ocs-cdn'] : undefined }
							);
							break;
						} catch (e) {
							// 用户点击切换：中断当前下载，仅用 CDN 源重试
							if (cdnSwitchRequested && isDownloadAborted(e)) {
								aborter = new AbortController();
								continue;
							}
							throw e;
						}
					}
				} catch (e) {
					// 全部下载源失败/网络不可用：错误展示在初始化窗口内（替代原生弹窗，避免被
					// alwaysOnTop 的 loading 窗口遮挡导致弹窗按钮无法点击），等待用户主动关闭
					logger.error('内置浏览器下载失败，所有下载源均不可用', e);
					const detail = e instanceof Error && e.message ? e.message : String(e);
					// 用户可能在下载期间已关闭窗口：重建并重新注册，用于展示错误
					if (loadingWin.isDestroyed()) {
						loadingWin = createLoadingWindow();
						loadingWin.once('ready-to-show', () => loadingWin.show());
						setInitLoadingWindow(loadingWin);
					}
					setInitStatus({
						status: 'error',
						message:
							'内置浏览器下载失败：所有下载源均不可用。\n' +
							'请检查网络连接（若开启了代理/VPN 软件，请确认其正在正常运行）后重启软件重试；' +
							'也可以暂时使用系统中已安装的其他浏览器。\n\n' +
							detail
					});
					await waitInitWindowClosed(loadingWin);
					return false;
				} finally {
					setInitSwitchSourceHandler(undefined);
					setInitCanSwitchToCdn(false);
				}
				setInitStatus({ status: 'loading', message: '内置浏览器下载完成' });
			}

			// 解压 + 移动 + 配置（与前端环境修复共用同一套逻辑）
			await extractAndConfigureBuiltinChrome(chromeZipPath, (p) => {
				setInitStatus({ status: 'loading', message: p.message });
			});

			// 开发模式（electron-vite dev）下不能 relaunch + quit：
			// quit 会让 electron-vite 判定应用退出并杀死整个 dev 进程（dev server 随之停止），
			// 而 relaunch 拉起的新实例脱离其进程管理，仍加载已失效的 dev server 地址，
			// 表现为白屏僵尸窗口（渲染进程未加载，close 事件无人响应，只能任务管理器强杀）。
			// 浏览器二进制已就绪，返回 false 直接继续正常启动流程（主窗口继续加载渲染层），无需重启。
			// （此前误返回 true：bootstrap 收到 true 会中断启动且 loading 闪屏已销毁，
			//  表现为「初始化完成后无任何反应」——win7 分支实测发现并修复）
			if (isDevMode()) {
				setInitStatus({ status: 'done', message: '内置浏览器初始化完成' });
				return false;
			}

			setInitStatus({ status: 'restart', message: '内置浏览器初始化完成，即将重启...' });
			await sleep(1000);
			if (process.platform === 'linux' && process.env.APPIMAGE) {
				app.relaunch({
					execPath: process.env.APPIMAGE,
					args: process.argv.slice(1)
				});
			} else {
				app.relaunch();
			}
			app.quit();
			return true;
		} catch (e) {
			logger.error('初始化谷歌浏览器失败', e);
			setInitStatus({ status: 'error', message: '初始化谷歌浏览器失败：' + String(e) });
			// 同样改为初始化窗口内展示错误并等待关闭，不再使用原生弹窗
			await waitInitWindowClosed(loadingWin);
			return false;
		} finally {
			// 应用即将 quit 时销毁无碍；错误分支也需关闭闪屏
			if (!loadingWin.isDestroyed()) {
				loadingWin.destroy();
			}
		}
	} catch (e) {
		logger.error('初始化谷歌浏览器失败', e);
		dialog.showErrorBox('初始化谷歌浏览器失败', String(e));
		return false;
	}
}

/**
 * 等待用户点击初始化窗口的关闭按钮（ocs-init:close 通道触发 destroy 后 'closed' 事件）；
 * 窗口已被销毁（用户下载期间已关闭）时立即返回
 */
function waitInitWindowClosed(win: BrowserWindow): Promise<void> {
	if (win.isDestroyed()) {
		return Promise.resolve();
	}
	return new Promise((resolve) => win.once('closed', () => resolve()));
}

function ensureChromeExecutablePermission(chromeFinalPath: string) {
	if (process.platform !== 'linux' && process.platform !== 'darwin') {
		return;
	}

	const executablePaths = [chromeFinalPath];
	if (process.platform === 'linux') {
		const chromeDir = path.dirname(chromeFinalPath);
		executablePaths.push(path.join(chromeDir, 'chrome_crashpad_handler'));
		executablePaths.push(path.join(chromeDir, 'chrome-sandbox'));
		executablePaths.push(path.join(chromeDir, 'chrome-wrapper'));
	}

	for (const executablePath of executablePaths) {
		if (!fs.existsSync(executablePath)) continue;
		try {
			fs.chmodSync(executablePath, 0o755);
		} catch (e) {
			logger.error('chmod chrome executable failed', { executablePath, error: String(e) });
		}
	}
}

function migrateLegacyBuiltinBrowserPath(chromeFinalPath: string) {
	try {
		const render = StoreData.get().render;
		if (!render || typeof render !== 'object') {
			return;
		}

		const currentPath = render?.setting?.launchOptions?.executablePath;
		const legacyChromeRoot = path.join(process.resourcesPath, 'bin', 'chrome');
		if (typeof currentPath === 'string' && currentPath.startsWith(legacyChromeRoot) && fs.existsSync(chromeFinalPath)) {
			render.setting.launchOptions.executablePath = chromeFinalPath;
			StoreData.set('render', render);
			logger.log('migrate builtin browser path', { from: currentPath, to: chromeFinalPath });
		}
	} catch (e) {
		logger.error('迁移内置浏览器路径失败', e);
	}
}
