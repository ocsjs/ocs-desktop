import { app, dialog, clipboard, shell } from 'electron';
import { autoUpdater, UpdateInfo } from 'electron-updater';
import { gt, lte } from 'semver';
import path from 'path';
import { NetUtils } from '../utils/net';
import { Logger } from '../logger';
import { StoreData } from '../store';
import { getCurrentWebContents, moveWindowToTop } from '../utils';
import { UpdateInformationResource, OCS_UPDATER, OCS_DOWNLOAD_PAGE, AppStore } from '@ocs-desktop/common';
import { sendToRenderer } from '../ipc/events';

const logger = Logger('updater');

/** 默认更新源目录（常量集中于 common/src/constants.ts，与 electron.builder.json publish.url 需保持同步） */
const DEFAULT_FEED_URL = OCS_UPDATER.feedUrl;

/** 保持“用户确认后才下载”的交互，由渲染层弹窗触发 downloadUpdate */
autoUpdater.autoDownload = false;
/** 下载完成后由 update-downloaded 统一提示并 quitAndInstall，避免退出时静默安装 */
autoUpdater.autoInstallOnAppQuit = false;
autoUpdater.logger = logger;

/**
 * 判断是否为“更新通道文件不存在”（latest.yml / latest-mac.yml 等尚未发布）。
 * 属于正常状态（发布闸门未审批或首次部署前），应保持静默，不弹错误框打扰用户。
 */
function isChannelNotFoundError(err: unknown): boolean {
	return /Cannot find channel "[\w.-]+\.yml"/.test(String(err));
}

let listening = false;
/** 最近一次检测到的更新信息（mac 引导式更新需要其中的安装包文件名，见 downloadMacUpdateAndGuide） */
let lastUpdateInfo: UpdateInfo | undefined;
/** 当前是否处于用户手动触发的检查更新流程（关闭自动更新后，仍允许手动检查展示更新提示） */
let manualCheck = false;

/** 是否允许自动检查更新与自动弹出更新提示（兼容旧配置：未设置时默认开启） */
function isAutoUpdateEnabled(): boolean {
	return StoreData.get().updater?.autoUpdate !== false;
}

function listenUpdaterEvents() {
	if (listening) {
		return;
	}
	listening = true;

	autoUpdater.on('update-available', async (info) => {
		// 事件触发时先捕获手动标记，随后拉取日志期间用户可能切换开关，以触发时刻为准
		const isManual = manualCheck;
		if (!isAutoUpdateEnabled() && !isManual) {
			logger.info('软件自动更新已关闭，忽略新版本通知', info.version);
			return;
		}
		logger.info('检测到新版本', info.version);
		lastUpdateInfo = info;
		/** 更新日志取自随三件套上传的 CHANGELOG.md，按版本区间截取为 markdown */
		const markdown = await resolveChangelogMarkdown(info.version, app.getVersion());
		if (!isAutoUpdateEnabled() && !isManual) {
			logger.info('拉取更新日志期间已关闭自动更新，跳过更新提示', info.version);
			return;
		}
		moveWindowToTop();
		const newVersion: UpdateInformationResource = {
			tag: info.version,
			markdown,
			description: { feat: [], fix: [], other: [] },
			url: ''
		};
		sendToRenderer(getCurrentWebContents(), 'detect-new-app-version', newVersion, isManual);
	});

	autoUpdater.on('download-progress', (progress) => {
		/** 对齐旧 IPC 参数格式 (rate, totalLength, chunkLength)，渲染层无需改动 */
		sendToRenderer(
			getCurrentWebContents(),
			'update-download',
			progress.bytesPerSecond,
			progress.total,
			progress.transferred
		);
	});

	autoUpdater.on('update-downloaded', () => {
		const isLinux = process.platform === 'linux';
		dialog.showMessageBox({
			title: 'OCS更新程序',
			// Linux（deb/AppImage）安装需系统提权（pkexec 授权框），且 dpkg 安装期间界面会短暂无响应
			message: isLinux
				? '更新包下载完毕，即将开始安装。\n过程中如弹出系统授权框，请输入密码完成安装，安装后软件将自动重启。'
				: '更新完毕，即将重启软件...',
			type: 'warning',
			noLink: true
		});
		setTimeout(() => {
			// isForceRunAfter=true 使 deb/AppImage 安装完成后自动重启
			// （NSIS 非静默安装会忽略该参数，不影响 Windows 行为）
			autoUpdater.quitAndInstall(false, isLinux);
		}, 1000);
	});

	autoUpdater.on('error', (err) => {
		// latest.yml 未发布（404）属正常状态，静默处理仅记录日志
		if (isChannelNotFoundError(err)) {
			logger.info('未发现已发布的更新文件（latest.yml 404），跳过本次检查');
			return;
		}
		// 关闭自动更新后不弹更新错误框打扰用户；手动检查仍保留错误反馈
		if (!isAutoUpdateEnabled() && !manualCheck) {
			logger.info('软件自动更新已关闭，忽略更新错误', String(err));
			return;
		}
		logger.error('更新失败', err);
		dialog
			.showMessageBox({
				title: 'OCS更新程序',
				message: 'OCS更新失败:\n' + err,
				type: 'error',
				noLink: true,
				defaultId: 1,
				buttons: ['继续使用', '复制错误日志']
			})
			.then(({ response }) => {
				if (response === 1) {
					clipboard.writeText(String(err));
				}
			});
	});
}

/** 当前生效的更新源目录（测试模式可在设置中覆盖），保证以 / 结尾 */
function effectiveFeedUrl() {
	return (StoreData.get().updater?.feedUrl || DEFAULT_FEED_URL).replace(/\/?$/, '/');
}

/**
 * 拉取更新源目录下的 CHANGELOG.md，截取 (current, latest] 区间的所有版本段落，
 * 拼接为 markdown 文本供渲染层展示。例如 2.9.xx 升级到 3.0.0，会包含期间所有版本的日志。
 */
async function resolveChangelogMarkdown(latest: string, current: string): Promise<string> {
	const changelogUrl = effectiveFeedUrl() + 'CHANGELOG.md';
	try {
		const { data } = await NetUtils.get(changelogUrl + '?t=' + Date.now(), { timeout: 15_000 });
		const sections = extractVersionSections(String(data), current, latest);
		if (sections.length === 0) {
			return `## ${latest}\n\n暂无详细更新日志`;
		}
		return sections.join('\n\n');
	} catch (e) {
		logger.error('获取更新日志失败', e);
		return `## ${latest}\n\n更新日志获取失败，可前往 ${OCS_DOWNLOAD_PAGE} 查看`;
	}
}

/** 从 CHANGELOG 全文中截取 (current, latest] 范围内的版本段落，并将标题规范化为 ## x.y.z（date） */
function extractVersionSections(changelog: string, current: string, latest: string): string[] {
	const sections: string[] = [];
	// 按二级标题切分，形如：## [2.11.0](https://.../compare/...) (2026-06-10)
	for (const block of changelog.split(/^(?=## )/m)) {
		const verMatch = block.match(/^## \[?(\d+\.\d+\.\d+)\]?/);
		if (!verMatch) {
			continue;
		}
		const ver = verMatch[1];
		if (gt(ver, current) && lte(ver, latest)) {
			const dateMatch = block.match(/\((\d{4}-\d{2}-\d{2})\)/);
			const body = block.slice(block.indexOf('\n')).trim();
			sections.push(`## ${ver}${dateMatch ? `（${dateMatch[1]}）` : ''}\n\n${body}`);
		}
	}
	return sections;
}

/** 应用设置中的更新测试配置（自定义更新源 / 允许降级），正式用户默认留空不影响线上 */
function applyUpdaterConfig() {
	const config = StoreData.get().updater;
	if (config?.feedUrl) {
		autoUpdater.setFeedURL({ provider: 'generic', url: config.feedUrl });
		logger.info('使用自定义更新源', config.feedUrl);
	}
	autoUpdater.allowDowngrade = config?.allowDowngrade === true;
	if (autoUpdater.allowDowngrade) {
		logger.info('已开启允许降级安装（测试模式）');
	}
}

export async function updater(config?: AppStore['updater'], manual = false) {
	listenUpdaterEvents();
	/**
	 * 渲染层手动检查更新时会携带最新配置（持久化防抖可能尚未落盘），
	 * 此处先同步到主进程 store，保证本次检查立即使用新值（如自定义更新源）
	 */
	if (config) {
		StoreData.set('updater', config);
	}
	applyUpdaterConfig();
	// 每次检查开始时刷新手动标记（启动自动检查会复位为 false）
	manualCheck = manual;
	if (!manual && !isAutoUpdateEnabled()) {
		logger.info('软件自动更新已关闭，跳过启动自动检查');
		return undefined;
	}
	logger.info('检查更新', { version: app.getVersion(), manual });
	// 弱网模式：3s 探测失败直接跳过更新检测，避免 checkForUpdates 在弱网下长时间挂起
	if (!(await NetUtils.probeNetwork())) {
		logger.info('弱网模式，跳过本次更新检测');
		return undefined;
	}
	try {
		// 15s 超时兜底：electron-updater 无显式超时，弱网环境下检测可能长时间挂起
		const result = await Promise.race([
			autoUpdater.checkForUpdates(),
			new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 15 * 1000))
		]);
		if (result?.updateInfo) {
			lastUpdateInfo = result.updateInfo;
		}
		const latest = result?.updateInfo?.version || app.getVersion();
		const hasUpdate =
			!!result?.updateInfo && (autoUpdater.allowDowngrade ? latest !== app.getVersion() : gt(latest, app.getVersion()));
		logger.info('检查更新结果', { current: app.getVersion(), latest, hasUpdate });
		return { current: app.getVersion(), latest, hasUpdate };
	} catch (e) {
		// latest.yml 未发布（404）属正常状态：手动检查时按“无可用更新”反馈而非报错
		if (isChannelNotFoundError(e)) {
			logger.info('未发现已发布的更新文件（latest.yml 404）', { version: app.getVersion() });
			return {
				current: app.getVersion(),
				latest: app.getVersion(),
				hasUpdate: false,
				message: `未发现已发布的更新（更新文件可能尚未发布），当前版本 ${app.getVersion()}`
			};
		}
		logger.error('检查更新失败', e);
		return undefined;
	}
}

/**
 * macOS 引导式更新（issue #121）：
 * electron-updater 的 mac 自动更新强制要求 ZIP 产物 + Apple Developer ID 签名，
 * 当前发布链两者均未提供（mac target 仅 dmg，ad-hoc 签名），自动更新必然失败。
 * 因此 mac 改为引导手动安装：下载 DMG（进度复用 update-download 事件）→ 打开镜像
 * → 用户拖拽安装；失败提供重试与官网兜底。拿到开发者证书后可切回自动更新（方案 A）。
 */
async function downloadMacUpdateAndGuide(): Promise<void> {
	const info = lastUpdateInfo;
	if (!info) {
		throw new Error('未检测到更新信息，请重新检查更新');
	}
	// 按当前架构匹配 dmg（ocs-x.y.z-setup-mac-arm64.dmg），兜底取任意 dmg
	const arch = process.arch === 'arm64' ? 'arm64' : 'x64';
	const file =
		info.files?.find((f) => f.url.endsWith('.dmg') && f.url.includes(`-mac-${arch}`)) ??
		info.files?.find((f) => f.url.endsWith('.dmg'));
	if (!file) {
		throw new Error('更新清单中未找到 macOS 安装包（DMG），请前往官网手动下载');
	}

	const url = effectiveFeedUrl() + file.url;
	const dest = path.join(app.getPath('temp'), file.url);
	logger.info('macOS 引导式更新：开始下载安装包', { url, version: info.version });

	let lastLoaded = 0;
	let lastTime = 0;
	try {
		await NetUtils.download(url, dest, {
			onProgress: (rate, total, loaded) => {
				// 进度推送对齐 update-download 既有格式（bytesPerSecond, totalLength, transferred），渲染层无需改动
				const now = Date.now();
				const speed = lastTime && now > lastTime ? Math.max(0, ((loaded - lastLoaded) / (now - lastTime)) * 1000) : 0;
				lastLoaded = loaded;
				lastTime = now;
				sendToRenderer(getCurrentWebContents(), 'update-download', speed, total, loaded);
			}
		});
	} catch (e) {
		logger.error('macOS 安装包下载失败', e);
		const { response } = await dialog.showMessageBox({
			title: 'OCS更新程序',
			message: `新版本（${info.version}）安装包下载失败：\n${String(e)}\n\n可点击重试，或前往官网手动下载安装。`,
			type: 'error',
			noLink: true,
			defaultId: 0,
			cancelId: 2,
			buttons: ['重试', '前往官网下载', '取消']
		});
		if (response === 0) {
			return downloadMacUpdateAndGuide();
		}
		if (response === 1) {
			await shell.openExternal(OCS_DOWNLOAD_PAGE);
		}
		return;
	}

	logger.info('macOS 安装包下载完成', { dest });
	const { response } = await dialog.showMessageBox({
		title: 'OCS更新程序',
		message:
			`新版本（${info.version}）安装包已下载完成。\n\n` +
			'点击「打开安装包」后将打开 DMG 镜像，请将其中的 OCS 拖拽到「应用程序」文件夹完成安装。\n软件将在打开安装包后自动退出。',
		type: 'info',
		noLink: true,
		defaultId: 0,
		cancelId: 1,
		buttons: ['打开安装包', '取消']
	});
	if (response === 0) {
		await shell.openPath(dest);
		app.quit();
	}
}

/**
 * 渲染层“确认更新”后调用：开始下载更新包。
 * IPC 方法名保持 updateApp 不变；macOS 走引导式下载（见 downloadMacUpdateAndGuide）。
 */
export async function updateApp() {
	if (process.platform === 'darwin') {
		await downloadMacUpdateAndGuide();
		return;
	}
	await autoUpdater.downloadUpdate();
}
