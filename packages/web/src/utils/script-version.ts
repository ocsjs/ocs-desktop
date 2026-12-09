import { bridge } from './bridge';
import { store, StoreUserScript } from '../store';

/**
 * 将 .user.js 链接转换为 .meta.js 链接，并移除 version 查询参数
 * 例：https://greasyfork.org/scripts/123/foo.user.js?version=2.0
 *   → https://greasyfork.org/scripts/123/foo.meta.js
 */
export function getMetaUrl(codeUrl: string): string {
	if (!codeUrl) return codeUrl;
	// 移除 ?version=xxx 查询参数，meta 只关心最新版本
	const url = new URL(codeUrl);
	url.searchParams.delete('version');
	// 替换 .user.js 为 .meta.js（按 pathname 判定：携带其他查询参数时完整 href 不以 .user.js 结尾）
	if (url.pathname.endsWith('.user.js')) {
		url.pathname = url.pathname.replace(/\.user\.js$/, '.meta.js');
		return url.toString();
	}
	// URL 不以 .user.js 结尾，可能不支持 meta.js 约定
	return url.toString();
}

/**
 * 从 meta.js 文本内容中解析 @version 字段
 * 复用与 user-scripts.ts 相同的正则逻辑
 */
export function parseVersionFromMeta(metaText: string): string | undefined {
	const metadata = metaText.match(/\/\/\s+==UserScript==([\s\S]+)\/\/\s+==\/UserScript==/)?.[1] || '';
	if (metadata === '') return undefined;

	const metadataList = (metadata.match(/\/\/\s+@(.+?)\s+(.*?)(?:\n|$)/g) || []).map((line) => {
		const words = line.match(/[\S]+/g) || [];
		return {
			key: (words[1] || '').replace('@', ''),
			value: words.slice(2).join(' ')
		};
	});

	const getVersion = (key: string) => {
		return metadataList.filter((l) => l.key === key).map((l) => l.value);
	};

	return getVersion('version')[0];
}

export interface FetchVersionResult {
	/** 解析到的远程版本号 */
	version: string | undefined;
	/**
	 * meta.js 是否可用
	 * - true: 正常获取到 meta.js（无论是否解析出 version）
	 * - false: meta.js 返回 404/403，说明该脚本源当前不支持 meta 约定
	 * - undefined: 网络异常等暂时性错误，下次仍需重试
	 */
	metaSupported: boolean | undefined;
}

/**
 * 获取远程脚本的最新版本号
 *
 * 优先请求 .meta.js；源站不支持 meta 约定（404/403）时回退读取完整 .user.js。
 * 官方 OCS 脚本即属于后者，不能使用过期的本地 info.version 代替线上版本。
 */
export async function fetchRemoteVersion(codeUrl: string): Promise<FetchVersionResult> {
	const metaUrl = getMetaUrl(codeUrl);
	console.log('脚本更新 meta-url', metaUrl);
	try {
		// 5s 超时：弱网环境下避免单脚本检查长时间挂起（并行检查 overall 预算随之收敛）
		const res = await bridge.methods.getWithStatus(metaUrl, { timeout: 5000 });
		console.log('脚本更新 res', res);
		const status: number | undefined = res?.status;
		if (status === 404 || status === 403) {
			try {
				const scriptRes = await bridge.methods.getWithStatus(codeUrl, { timeout: 5000 });
				const scriptStatus: number | undefined = scriptRes?.status;
				if (scriptStatus && (scriptStatus < 200 || scriptStatus >= 300)) {
					return { version: undefined, metaSupported: undefined };
				}
				const version = typeof scriptRes?.data === 'string' ? parseVersionFromMeta(scriptRes.data) : undefined;
				return { version, metaSupported: false };
			} catch {
				return { version: undefined, metaSupported: undefined };
			}
		}
		if (status && (status < 200 || status >= 300)) {
			// 其他 HTTP 错误（5xx 等），视为暂时性错误
			return { version: undefined, metaSupported: undefined };
		}
		const metaText = res?.data;
		if (typeof metaText === 'string') {
			const version = parseVersionFromMeta(metaText);
			return { version, metaSupported: true };
		}
		return { version: undefined, metaSupported: true };
	} catch {
		// 网络异常，视为暂时性错误
		return { version: undefined, metaSupported: undefined };
	}
}

/**
 * 轻量級版本比较函数，按 "." 分割逐段比较数值
 * 返回 -1 表示 v1 < v2，0 表示相等，1 表示 v1 > v2
 */
export function compareVersions(v1: string, v2: string): number {
	const parts1 = v1.split('.').map((p) => parseInt(p, 10) || 0);
	const parts2 = v2.split('.').map((p) => parseInt(p, 10) || 0);
	const maxLen = Math.max(parts1.length, parts2.length);

	for (let i = 0; i < maxLen; i++) {
		const n1 = parts1[i] ?? 0;
		const n2 = parts2[i] ?? 0;
		if (n1 > n2) return 1;
		if (n1 < n2) return -1;
	}
	return 0;
}

/**
 * 从 code_url 中提取 ?version=xxx 参数
 * 如果存在，说明用户指定了该版本
 *
 * 版本号可能包含字母、点号、连字符、逗号等，如 1.0.0-beta、2.0a、1,0,0
 * 因此匹配到下一个 & 或字符串结尾为止，而非限定字符集
 */
export function getSpecifiedVersion(codeUrl: string): string | undefined {
	if (!codeUrl) return undefined;
	const match = codeUrl.match(/[?&]version=([^&]+)/);
	return match ? decodeURIComponent(match[1]) : undefined;
}

/** 需要安装的脚本项，携带确定的最新版本号 */
export interface ScriptToInstall {
	script: StoreUserScript;
	/** 确定的最新版本号，安装成功后写入全局兼容字段和当前 profile 版本清单 */
	latestVersion: string;
}

/**
 * 过滤出需要安装/更新的脚本
 *
 * 判定逻辑：
 * 1. isLocalScript → 始终安装（本地脚本可能被修改了）
 * 2. 强制安装开关开启 → 始终安装
 * 3. 当前 profile 无安装版本 → 始终安装（首次安装或历史标记迁移）
 * 4. code_url 含 ?version=xxx（用户指定了版本）→ 与当前 profile 的安装版本比较，不同则安装
 * 5. 其他网络脚本 → fetchRemoteVersion 获取远程最新版本 → 与当前 profile 的安装版本比较
 *    meta.js 返回 404/403 时回退解析完整脚本；暂时性网络异常则跳过本次检查，下次启动重试
 *
 * opts.skipRemoteCheck：弱网模式下整体跳过步骤 5 的远程检查，
 * 已安装脚本一律视为最新（未安装过的脚本仍按步骤 3 安装）
 *
 * opts.profileInitialized / opts.profileInstalledVersions：目标 profile 的安装标记与独立版本清单。
 * 启动链路必须同时传入；历史标记没有版本清单时按首次安装处理，避免沿用其他实例的全局版本记录。
 */
export async function filterScriptsNeedingInstall(
	scripts: StoreUserScript[],
	opts?: {
		skipRemoteCheck?: boolean;
		profileInitialized?: boolean;
		/** 目标 profile 内各脚本的成功安装版本，键为脚本 ID */
		profileInstalledVersions?: Record<string, string>;
	}
): Promise<ScriptToInstall[]> {
	const forceUpdate = store.render.setting.browser.forceUpdateScript;
	const result: ScriptToInstall[] = [];
	/** 需要远程版本检查的脚本，先收集后并行请求 */
	const needRemoteCheck: { script: StoreUserScript; codeUrl: string; installedVersion: string }[] = [];

	for (const script of scripts) {
		const codeUrl = script.info?.code_url || script.url;

		// 1. 本地脚本始终安装
		if (script.isLocalScript) {
			result.push({ script, latestVersion: script.info?.version || '' });
			continue;
		}

		// 2. 强制安装模式始终安装
		if (forceUpdate) {
			result.push({ script, latestVersion: script.info?.version || '' });
			continue;
		}

		// 启动链路始终传 profile 状态：已初始化 profile 只认自己的版本记录；
		// 历史标记没有版本清单时按未安装处理，重装一次以修复全局记录造成的误判。
		const installedVersion =
			opts?.profileInitialized === undefined
				? script.lastInstalledVersion
				: opts.profileInitialized
				? opts.profileInstalledVersions?.[String(script.id)]
				: undefined;

		// 3. 当前 profile 从未成功安装过 → 首次安装
		if (!installedVersion) {
			result.push({ script, latestVersion: script.info?.version || '' });
			continue;
		}

		// 4. 用户指定了版本 → 比较当前 profile 的安装版本与指定版本，不同则安装
		const specifiedVersion = getSpecifiedVersion(codeUrl);
		if (specifiedVersion) {
			if (compareVersions(installedVersion, specifiedVersion) !== 0) {
				result.push({ script, latestVersion: specifiedVersion });
			}
			continue;
		}

		needRemoteCheck.push({ script, codeUrl, installedVersion });
	}

	// 弱网模式：跳过远程版本检查，已安装脚本视为最新
	if (opts?.skipRemoteCheck) {
		return result;
	}

	// 5. 并行获取远程最新版本（N 个脚本同时请求，整体耗时从 N×单请求 降为 max(单请求)）
	const fetchResults = await Promise.all(needRemoteCheck.map(({ codeUrl }) => fetchRemoteVersion(codeUrl)));

	for (let i = 0; i < needRemoteCheck.length; i++) {
		const { script, installedVersion } = needRemoteCheck[i];
		const fetchResult = fetchResults[i];

		if (fetchResult.version === undefined) {
			// 暂时性网络异常或正文无版本信息 → 跳过本次更新，下次启动重试
			continue;
		}

		// meta.js 或其完整脚本回退拿到真实线上版本后，与当前 profile 的安装版本比较
		if (compareVersions(installedVersion, fetchResult.version) !== 0) {
			result.push({ script, latestVersion: fetchResult.version });
		}
	}

	return result;
}
