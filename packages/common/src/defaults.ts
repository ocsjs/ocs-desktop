/**
 * 应用默认配置单一真相源（主进程与渲染进程共享）。
 *
 * 本文件仅包含纯静态数据，不 import electron / fs / path / document，
 * 可安全经 '@ocs-desktop/common'（主进程）与 '@ocs-desktop/common/web'（渲染进程）两端引用。
 * 主进程负责初始化补缺、写盘补缺与重置设置；渲染进程仅引用主进程补全后的结果。
 *
 * 默认值对象的方法体即渲染层 WebStore 的类型真相源（ReturnType<typeof createDefaultRender>），
 * 字段说明以 JSDoc 直接写在值定义上方，IDE 悬停与类型推导共享同一处注释。
 */
import { DEFAULT_BROWSER_LOCALE, DEFAULT_SERVER_PORT } from './constants';
import type { BrowserLanguage, StoreUserScript } from './types';

/** 非 Electron 运行时字段的静态默认配置（运行时 name/version/paths 由主进程计算）。
 *  AppStore 的静态字段类型由此对象推导（见 types.ts），字段说明以 JSDoc 写在值定义上方 */
export const DEFAULT_APP_STORE = {
	window: {
		/** 窗口置顶 */
		alwaysOnTop: false,
		/** 开机自启 */
		autoLaunch: false,
		/** 后台运行：关闭窗口时自动隐藏到系统托盘，浏览器保持运行（默认关闭） */
		hideToTrayOnClose: false
	},
	server: {
		port: DEFAULT_SERVER_PORT,
		/** @deprecated 安全加固后令牌改内存态持有，此字段恒为空，仅为兼容旧配置保留 */
		authToken: ''
	},
	updater: {
		/** 软件自动更新：开启时启动自动检查并提示新版本；关闭后不再接收更新通知与自动更新提示（仍可手动检查更新） */
		autoUpdate: true,
		/** 自定义更新源目录（latest.yml 所在 URL），留空使用构建时 publish.url 默认源 */
		feedUrl: '',
		/** 自定义软件信息接口 URL（更新日志来源），留空使用默认 ocs-app-infos.json */
		infosUrl: '',
		/** 允许降级/同版本覆盖安装（重复测试用） */
		allowDowngrade: false,
		/** 强制指定内置浏览器下载源（'' 默认按优先级降级） */
		chromeSource: '',
		/** 手动 HTTP 代理（留空走系统代理自动检测） */
		proxyUrl: ''
	},
	/** 脚本资源覆盖（开发者设置-脚本调试，留空使用默认线上地址 OCS_SCRIPT_RESOURCES） */
	scriptResources: {
		/** OCS index 脚本地址 */
		index: ''
	}
};

/**
 * 渲染进程数据（render）的默认值工厂，同时作为 WebStore 类型的推导来源。
 * 以函数形式提供，避免 root.createTime 在模块加载期固化；主进程补缺与重置设置均复用此工厂。
 */
export function createDefaultRender() {
	return {
		/** 用户脚本列表 */
		scripts: [] as StoreUserScript[],
		/** 通知列表 */
		notifies: [] as any[],
		browser: {
			currentFolderUid: '',
			currentBrowserUid: '',
			/** 根目录 */
			root: {
				name: '根目录',
				parent: undefined,
				createTime: Date.now(),
				type: 'root' as const,
				uid: 'root-folder',
				children: {} as Record<string, any>,
				renaming: false
			},
			tags: {} as Record<string, { color: string; count: number }>,
			search: {
				/** 名字或者备注搜索 */
				value: '',
				tags: [] as string[],
				results: undefined
			}
		},
		setting: {
			browserType: 'diy' as 'diy' | 'local' | 'setup',
			/** 界面模式：简洁模式 / 专业模式 */
			mode: 'simple' as 'simple' | 'professional',
			/** 简洁模式卡片布局列数 */
			simpleCardColumns: 2 as 1 | 2 | 3 | 4,
			/** 简洁模式卡片样式：卡片 / 紧凑（去卡片样式 2px 间隔） / 平铺（全部浏览器去边距平铺铺满） */
			simpleCardStyle: 'card' as 'card' | 'compact' | 'tile',
			/** 简洁模式下仅显示正在运行的浏览器（卡片/紧凑/平铺均生效） */
			simpleRunningOnly: false,
			/** 浏览器启动参数 */
			launchOptions: {
				executablePath: ''
			},
			/** 当前的主题 */
			theme: {
				/** 主题模式：light 白天 / dark 夜间 / auto 跟随系统 */
				mode: 'auto' as 'light' | 'dark' | 'auto',
				/** 主题颜色：blue 默认蓝（对应 theme.less 中 body[theme-color='xxx'] 预设） */
				color: 'blue' as 'blue' | 'purple' | 'orange' | 'green' | 'cyan'
			},
			/** ocs 特殊配置 */
			ocs: {
				/** 当前配置名 */
				currentProjectName: '',
				/** 全局配置 */
				store: {} as any,
				/** 是否同步OCS配置 */
				openSync: false
			},
			browser: {
				/** 浏览器语言：控制网站语言、Accept-Language 与浏览器界面，重启浏览器后生效 */
				language: DEFAULT_BROWSER_LOCALE as BrowserLanguage,
				/** 浏览器缓存大小预警阈值（GB） */
				cachesSizeWarningPoint: 10,
				/** 是否启用浏览器原版对话框 */
				enableDialog: false,
				/** 是否强制更新/安装脚本 */
				forceUpdateScript: false,
				/** 是否在浏览器卡片/监控页面中显示运行时界面预览（Page.startScreencast 推流） */
				screenshotPreview: true,
				/** 预览帧率档位：high(~30fps) / medium(~15fps) / low(~6fps) */
				screenshotFramerate: 'low' as 'high' | 'medium' | 'low',
				/** 预览画质档位：控制分辨率与 jpeg 质量（帧尺寸 = min(显示尺寸×DPR, 档位上限)，背压自动降速），ultra(2K) / high / medium / low */
				screenshotQuality: 'medium' as 'ultra' | 'high' | 'medium' | 'low',
				/** 浏览器增强（防休眠/防冻结）：启动时附加防节流参数并注入静音音频豁免，仅对新启动的浏览器生效 */
				browserEnhancement: false,
				/** 会话状态保持：浏览器运行期间快照 Cookie 到主进程内存快照存储，下次启动注入恢复（永不落盘，软件退出即失效） */
				sessionKeepalive: true,
				/** CPU/内存启动预检测：启动浏览器前检测剩余内存与 CPU 负载，不足时拦截启动；关闭后忽略警告直接启动 */
				memoryCheck: true,
				/** 网络缓存加速：脚本猫/GreasyFork 等站点的脚本下载与搜索 API 磁盘缓存；关闭后恢复原始实时加载 */
				networkCache: true,
				/** 站点级缓存开关（键为 CACHEABLE_SITES 的 id；缺省视为开启） */
				networkCacheSites: {} as Record<string, boolean>,
				/** 验证码手动模式：未安装 OCR 识别模块时不报错不提示安装，检测到验证码时提示人工干预 */
				ocrManual: false,
				/** 导航页设置 */
				bookmarkPage: {
					/** 是否启用自定义导航页（关闭后不更改浏览器新建页面，显示默认空白导航页） */
					enable: true,
					/** 是否启用导航页搜索引擎功能 */
					enableSearch: true,
					/** 是否启用导航页快捷平台访问 */
					enableQuickAccess: true,
					/** 自定义网站列表 */
					customSites: [] as { name: string; url: string }[],
					/** 自定义网站分组显示位置：顶部（快捷访问上方）/ 底部（快捷访问下方，默认） */
					customSitePosition: 'bottom' as 'top' | 'bottom'
				}
			},
			/** 开发者设置（界面仅在「工具 → 开发者工具」点击后显示，开关本身对所有用户生效） */
			dev: {
				/**
				 * 软件辅助：开启后软件监听浏览器路由（ocs-environment / ocs-script-actions），
				 * 与用户脚本联动提供自动化增强（点击、填写等页面动作）。
				 * 关闭后脚本不再识别为 playwright 环境，自动化增强不可用（可用于性能排查）。
				 * 仅对之后启动的浏览器生效。
				 */
				scriptAssistance: true,
				/**
				 * 文件下载优化：开启后恢复浏览器原生下载行为（气泡显示真实文件名、文件原生落盘），
				 * 模拟真实下载；关闭后回退为 Playwright 托管下载，可能出现无法下载或文件名异常。
				 * 仅对之后启动的浏览器生效。
				 */
				downloadOptimization: true,
				/** 数据加密：关闭后配置数据按明文存储于 config.json（不执行加密） */
				dataEncryption: true,
				/**
				 * 系统自动化程序开关（键为脚本名 system:xxx；缺省视为启用）。
				 * 开发者调试用：可单独停用某个系统自动化程序，仅对之后启动的浏览器生效。
				 */
				systemScripts: {} as Record<string, boolean>
			}
		},
		langs: {} as Record<string, string>,
		state: {
			/** 是否展示「欢迎使用」介绍弹窗（仅首次进入展示，纯介绍无初始化功能；
			 *  环境检测与补全已改为启动浏览器时被动自动执行） */
			welcome: true,
			/** 是否展示「新建浏览器自动初始化」弹窗 */
			newBrowserSetup: false,
			mini: false,
			responsive: 'small' as 'mini' | 'small',
			// 窗口高度由渲染层挂载后写入（此处不引用 document，保证主进程可安全调用）
			height: 0,
			/** 当前界面标题（标题栏居中显示文本，路由切换时赋值） */
			title: 'OCS桌面版 - 首页',
			/** 已读的提示记录 */
			read_record: {
				user_script_usage: false,
				browser_usage: false,
				automation_script_usage: false,
				/** 应用设置-使用提示：折叠状态 */
				resources_usage: false
			},
			/** 新手使用指引完成记录（达成一次即永久标记） */
			guide: {
				/** 步骤1：软件设置/浏览器环境就绪 */
				init: false,
				/** 步骤2：成功启动浏览器 */
				launch: false
			}
		}
	};
}
