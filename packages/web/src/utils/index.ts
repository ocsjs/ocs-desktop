import { h, reactive } from 'vue';
import { store } from '../store';
import dayjs from 'dayjs';
import { Message, Modal } from '@arco-design/web-vue';
import { bridge } from './bridge';
import { notify, sanitizeHtml } from './notify';
import MarkdownText from '../components/MarkdownText.vue';
import { OCSApi, OCS_API, OCS_UPDATER, OCS_DOWNLOAD_PAGE, DEFAULT_SERVER_PORT, Infos } from '@ocs-desktop/common/web';
import { onRendererEvent, ensureUpdaterChangelogStyle } from './ipc';
import axios from 'axios';
import { marked } from 'marked';

export function sleep(timeout: number) {
	return new Promise((resolve) => setTimeout(resolve, timeout));
}

/**
 * 防抖
 * @param fn 方法
 * @param period 间隔
 */
export function debounce(fn: Function, period: number) {
	let timer: number | null = null;
	return function () {
		if (timer !== null) {
			clearTimeout(timer);
		}
		timer = setTimeout(fn, period);
	};
}

/**
 * 检测 json 语法
 * @param jsonString json 字符串
 */
export function jsonLint(jsonString: string) {
	try {
		JSON.parse(jsonString);
	} catch (e) {
		const msg = (e as Error).message;
		const match = msg.match(/Unexpected token(.*)in JSON at position (\d+)/);
		const position = parseInt(match?.[2] || '0');
		let count = 0;
		let line = 0;
		for (const str of jsonString.split('\n')) {
			count += str.length + 1;

			if (count >= position) {
				return {
					token: match?.[1],
					line
				};
			}

			line++;
		}
	}
}

export function date(time: number) {
	return dayjs(time).format('YYYY-MM-DD');
}

export function datetime(time: number) {
	return dayjs(time).format('YYYY-MM-DD hh:mm');
}

/**
 * 相对时间显示：按 秒/分/时/天 逐级换算，超过 30 天显示具体日期时间
 * （用于操作历史等列表，具体时间可通过 tooltip 补充展示）
 */
export function relativeTime(time: number) {
	const diff = Date.now() - time;
	if (diff < 0) return datetime(time);

	const seconds = Math.floor(diff / 1000);
	if (seconds < 60) return `${Math.max(seconds, 1)} 秒前`;

	const minutes = Math.floor(seconds / 60);
	if (minutes < 60) return `${minutes} 分钟前`;

	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours} 小时前`;

	const days = Math.floor(hours / 24);
	if (days < 30) return `${days} 天前`;

	return datetime(time);
}

/**
 * 获取远程通知
 * @param readAll 是否阅读全部
 */
export async function fetchRemoteNotify(readAll: boolean) {
	try {
		const infos = await getRemoteInfos();

		let remoteNotify = infos.notify;
		const storeNotify: typeof infos.notify = store.render.notifies;
		/** 寻找未阅读的通知 */
		if (!readAll) {
			remoteNotify = remoteNotify.filter(
				(item) => storeNotify.findIndex((localeItem) => item?.id === localeItem?.id) === -1
			);
		}

		if (remoteNotify.length) {
			Modal.open({
				title: () => '📢 最新公告',
				titleAlign: 'center',
				okText: readAll ? '确定' : '朕已阅读',
				cancelText: readAll ? '取消' : '下次一定',
				hideCancel: false,
				width: 600,
				content: () =>
					h(
						'div',
						{
							class: 'ocs-notify-rich',
							style: {
								maxHeight: '320px',
								overflow: 'auto'
							}
						},
						[
							// 注入局部样式：限制公告内媒体（img/video 等）不超出弹窗宽度
							h('style', '.ocs-notify-rich img, .ocs-notify-rich video { max-width: 100%; height: auto; }'),
							...remoteNotify.map((item) =>
								h('div', [
									h(
										'div',
										{
											style: {
												marginBottom: '6px',
												fontWeight: 'bold'
											}
										},
										item?.id || '无标题'
									),
									h(
										'ul',
										// 富文本渲染：复用 notify 通道的 HTML 白名单消毒器，img/video 等白名单标签可显示，危险标签/属性被剥离
										item.content.map((text: string) => h('li', { innerHTML: sanitizeHtml(text) }))
									)
								])
							)
						]
					),
				onOk() {
					if (!readAll) {
						store.render.notifies = [...store.render.notifies].concat(remoteNotify);
					}
				},
				onCancel() {}
			});
		}
	} catch (e) {
		Message.error('最新通知获取失败：' + e);
	}
}

/**
 * 获取远程语言文件
 */
export async function fetchRemoteLangs() {
	try {
		// 8s 超时：弱网环境下避免语言文件请求无限挂起
		const infos = await axios.get(OCS_API.langs + '?t=' + Date.now(), {
			timeout: 8000,
			headers: {
				'content-type': 'application/json'
			}
		});

		try {
			JSON.parse(JSON.stringify(infos.data));
			store.render.langs = infos.data;
		} catch {}
	} catch (e) {
		Message.error('获取语言文件失败：' + e);
	}
}

/**
 * 弱网探测：3s 内拿不到 CDN 响应即判定弱网，结果缓存 30s（并发调用合并）。
 * 用于启动前快速降级：弱网时跳过脚本版本检查等非关键外网请求。
 */
let _weakNetProbeAt = 0;
let _weakNetResult = false;
let _weakNetInflight: Promise<boolean> | undefined;
export function detectWeakNetwork(): Promise<boolean> {
	const now = Date.now();
	if (now - _weakNetProbeAt < 30 * 1000) {
		return Promise.resolve(_weakNetResult);
	}
	if (_weakNetInflight) {
		return _weakNetInflight;
	}
	_weakNetInflight = bridge.methods
		.getWithStatus(OCS_API.infos, { timeout: 3000 })
		.then((res) => !((res?.status ?? 0) > 0))
		.catch(() => true)
		.then((weak) => {
			_weakNetProbeAt = Date.now();
			_weakNetResult = weak;
			_weakNetInflight = undefined;
			if (weak) {
				console.warn('[net] 网络探测失败（3s 无响应），进入弱网模式');
			}
			return weak;
		});
	return _weakNetInflight;
}

/**
 * 拉取更新日志 markdown（与 electron-updater 同源：更新源目录下的 CHANGELOG.md），
 * 支持开发者设置的自定义更新源覆盖（store.updater.feedUrl），与主进程 effectiveFeedUrl 行为一致
 */
export async function fetchChangelogMarkdown(): Promise<string> {
	const base = (store.updater?.feedUrl || OCS_UPDATER.feedUrl).replace(/\/?$/, '/');
	// ?t= 防 CDN 缓存；15s 超时避免弱网挂起
	const { data } = await axios.get(base + OCS_UPDATER.changelogFileName + '?t=' + Date.now(), {
		timeout: 15 * 1000
	});
	// 剥离文件首行的「# Changelog」标题（弹窗已有标题，重复展示冗余）
	return String(data).replace(/^\s*#+\s*changelog\s*\r?\n/i, '');
}

/** 显示与顶部栏一致的更新日志弹窗 */
export async function showVersionLogs() {
	let changelog = '';
	try {
		changelog = await fetchChangelogMarkdown();
	} catch (err) {
		Message.error('更新日志获取失败：' + err);
		return;
	}

	ensureUpdaterChangelogStyle();
	Modal.open({
		title: () => '🎉更新日志',
		titleAlign: 'center',
		okText: '确定',
		hideCancel: true,
		simple: false,
		width: 600,
		content: () =>
			h('div', [
				h('div', [
					'可前往官网下载最新版本：',
					h(
						'a',
						{
							href: OCS_DOWNLOAD_PAGE,
							target: '_blank'
						},
						OCS_DOWNLOAD_PAGE
					)
				]),
				h('div', ['当前软件版本：', store.version]),
				h('div', {
					class: 'update-changelog-content',
					innerHTML: marked.parse(changelog || '暂无更新日志'),
					// markdown 中的链接（commit/compare 链接）统一用系统浏览器打开
					onClick: (event: MouseEvent) => {
						const anchor = (event.target as HTMLElement).closest('a');
						if (anchor) {
							event.preventDefault();
							bridge.shell.openExternal(anchor.href);
						}
					}
				})
			])
	});
}

/**
 * 获取 infos.json
 */
let temp_infos: Infos | undefined;
export async function getRemoteInfos() {
	if (temp_infos) {
		return temp_infos;
	}
	/** 开发者设置中可覆盖信息接口（测试环境联调），留空用默认 */
	temp_infos = await OCSApi.getInfos(store.updater?.infosUrl || undefined);
	return temp_infos;
}

/** 下载文件到指定路径 */
export async function download({
	name,
	dest,
	url
}: {
	/** 显示文件名 */
	name: string;
	/** 下载路径 */
	dest: string;
	/** url */
	url: string;
}) {
	const listener = (channel: string, rate: number, chunkLength: number, totalLength: number) => {
		installListener(name, channel, rate, chunkLength, totalLength);
	};

	// 监听下载进度（参数序见 IpcEventMap.download：channel, rate, totalLength, chunkLength=已下载字节）
	// 参数显式标注类型：TS 4.9 对多参数回调的泛型元组上下文推断会退化为全频道联合
	const offDownload = onRendererEvent(
		'download',
		(channel: string, rate: number, totalLength: number, chunkLength: number) =>
			listener(channel, rate, chunkLength, totalLength)
	);
	try {
		// 下载
		return await bridge.methods.download('download-file-' + name, url, dest);
	} catch (err) {
		// @ts-ignore
		Message.error('下载错误 ' + err.message);
	} finally {
		// 成功/失败都必须取消订阅：成功路径 return 也会跳过尾部语句导致监听器泄漏
		offDownload();
	}
}

function installListener(name: string, channel: string, rate: number, chunkLength: number, totalLength: number) {
	if (channel === 'download-file-' + name) {
		if (rate === 100) {
			return notify(
				'文件下载',
				`${name} 下载完成: ${(totalLength / 1024 / 1024).toFixed(2)}MB`,
				'download-file-' + name,
				{
					type: 'success',
					duration: 0
				}
			);
		} else {
			return notify(
				'文件下载',
				`${name} 下载中: ${(chunkLength / 1024 / 1024).toFixed(2)}MB/${(totalLength / 1024 / 1024).toFixed(2)}MB`,
				'download-file-' + name,
				{
					type: 'info',
					duration: 0
				}
			);
		}
	}
}

/** 显示关于软件说明 */
export async function about() {
	try {
		const guide = await bridge.methods.get(OCS_API.guide);
		Modal.info({
			title: '软件使用教程',
			closable: true,
			simple: false,
			maskClosable: false,
			footer: false,
			width: 'auto',
			bodyStyle: {
				maxWidth: '800px'
			},
			content: () =>
				h(MarkdownText, {
					content: guide,
					style: {
						maxHeight: '70vh'
					}
				})
		});
	} catch (e) {
		Message.error('获取教程失败：' + e);
	}
}

/** 解析后的主题状态：是否深色 + 系统是否深色。供 Shadow DOM 等无法被 body[arco-theme] 穿透的场景响应深色变化 */
export const themeState = reactive({ dark: false, systemDark: false });

// 初始化系统深浅色：用主进程 nativeTheme.shouldUseDarkColors（比渲染层 matchMedia 更可靠）
try {
	themeState.systemDark = (await bridge.methods.getSystemDark()) as boolean;
} catch (e) {
	console.error('读取系统主题失败：' + e);
}

/** 根据 theme.mode 与系统偏好解析当前是否深色 */
function resolveDark(): boolean {
	const mode = store.render.setting.theme.mode;
	if (mode === 'dark') return true;
	if (mode === 'light') return false;
	return themeState.systemDark;
}

/** 应用主题：同步设置 body 属性与 themeState，异步设置标题栏 */
export async function changeTheme() {
	themeState.dark = resolveDark();
	// 同步设置 body 主题属性，Arco 组件立即响应
	if (themeState.dark) {
		document.body.setAttribute('arco-theme', 'dark');
	} else {
		document.body.removeAttribute('arco-theme');
	}
	// 应用主题颜色：body[theme-color] 驱动 theme.less 中的颜色预设（blue 为默认色，无需设置属性）
	const themeColor = store.render.setting.theme.color || 'blue';
	if (themeColor === 'blue') {
		document.body.removeAttribute('theme-color');
	} else {
		document.body.setAttribute('theme-color', themeColor);
	}
	// 标题栏颜色需平台判断（macOS 不使用自定义标题栏）
	const platform = await bridge.methods.getPlatform();
	document.body.classList.add('platform-' + platform);
	if (platform !== 'darwin') {
		// height 与窗口创建时的 titleBarOverlay.height 保持一致（32 = --title-height），
		// 否则主题切换后覆盖层高度被重置，Linux 下控制按钮渲染位置会太靠上
		bridge.win.setTitleBarOverlay(
			themeState.dark
				? { color: '#2C2C2C', symbolColor: 'white', height: 32 }
				: { color: '#fff', symbolColor: 'black', height: 32 }
		);
	}
}

/** 初始化系统深浅色偏好监听：auto 模式下系统切换时实时跟随（由主进程 nativeTheme 推送） */
let themeListenerInited = false;
export function initThemeSystemListener() {
	if (themeListenerInited) return;
	themeListenerInited = true;
	onRendererEvent('system-theme-change', (dark) => {
		themeState.systemDark = dark;
		if (store.render.setting.theme.mode === 'auto') {
			changeTheme();
		}
	});
}

export function setAutoLaunch() {
	bridge.methods.autoLaunch();
}

export function setAlwaysOnTop() {
	bridge.win.setAlwaysOnTop(store.window.alwaysOnTop);
}

// 再导出保持既有导入路径可用（实现位于零依赖的 errors.ts，防 index ↔ remote 循环依赖）
export { isTransientNetworkError } from './errors';

export function size(num: number) {
	return (
		(
			[
				['GB', Math.pow(1024, 3)],
				['MB', Math.pow(1024, 2)],
				['KB', Math.pow(1024, 1)],
				['B', 1]
			] as [string, number][]
		)
			.map((i) => [i[0], Math.floor(num / i[1])])
			.find((i) => parseFloat(i[1].toString()) > 0)
			// @ts-ignore
			?.reduce((pre, cur) => cur + pre) ?? '0 B'
	);
}

export function goto(link: string) {
	window.open(link, '_blank');
}

/** 通过本地服务代理加载图标，解决跨域问题 */
export function iconUrl(url?: string): string {
	if (!url) return '';
	// 端口需与其他位置一致读取 store（原硬编码 15319，改端口后此处会失效）；
	// store.server 仅存在于软件内环境，导航页运行在被启动的浏览器中时无此字段，需兜底默认端口
	const port = store.server?.port || DEFAULT_SERVER_PORT;
	return `http://localhost:${port}/icon?url=${encodeURIComponent(url)}`;
}
