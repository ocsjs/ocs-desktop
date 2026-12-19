import { bridge } from './bridge';

export interface OCSRuntimeResources {
	code: string;
	css: string;
	source: 'network' | 'cache';
	cachedAt?: number;
}

interface CachedRuntime {
	code: string;
	css: string;
	time: number;
}

function errorMessage(error: unknown) {
	return error instanceof Error ? error.message : String(error);
}

function validText(value: unknown): value is string {
	return typeof value === 'string' && value.trim().length > 0;
}

function toRuntimeResources(cached: CachedRuntime): OCSRuntimeResources {
	return { code: cached.code, css: cached.css, source: 'cache', cachedAt: cached.time };
}

export async function readOCSRuntimeCache(indexUrl: string, styleUrl: string): Promise<CachedRuntime | undefined> {
	const cached = await bridge.methods.readOCSRuntimeCache(indexUrl, styleUrl);
	if (cached && validText(cached.code) && validText(cached.css) && typeof cached.time === 'number') {
		return cached;
	}
	return undefined;
}

/**
 * 获取同一代 OCS 配置运行时。网络任一资源失败时整包回退上次可用缓存，
 * 不把远程 JS 与缓存 CSS（或反向）混合使用。
 */
export async function loadOCSRuntimeResources(
	indexUrl: string,
	styleUrl: string,
	preferCache = false
): Promise<OCSRuntimeResources> {
	if (preferCache) {
		try {
			const cached = await readOCSRuntimeCache(indexUrl, styleUrl);
			if (cached) return toRuntimeResources(cached);
		} catch (error) {
			console.warn('[OCSRuntime] 优先读取缓存失败，尝试在线加载', error);
		}
	}

	try {
		const [code, css] = await Promise.all([
			bridge.methods.get(indexUrl, { responseType: 'text', timeout: 15 * 1000 }),
			bridge.methods.get(styleUrl, { responseType: 'text', timeout: 15 * 1000 })
		]);
		if (!validText(code) || !validText(css)) {
			throw new Error('远程运行时或样式内容为空/格式不正确');
		}
		return { code, css, source: 'network' };
	} catch (networkError) {
		try {
			const cached = await readOCSRuntimeCache(indexUrl, styleUrl);
			if (cached) {
				console.warn('[OCSRuntime] 在线加载失败，回退上次可用整包缓存', networkError);
				return toRuntimeResources(cached);
			}
		} catch (cacheError) {
			throw new Error(`在线加载失败：${errorMessage(networkError)}；缓存读取也失败：${errorMessage(cacheError)}`);
		}
		throw new Error(`在线加载失败且没有可用缓存：${errorMessage(networkError)}`);
	}
}

/** 只有完整初始化和面板冒烟渲染成功后才能调用，失败候选不得覆盖 Last Known Good。 */
export async function saveOCSRuntimeCache(indexUrl: string, styleUrl: string, resources: OCSRuntimeResources) {
	if (resources.source !== 'network') return;
	await bridge.methods.writeOCSRuntimeCache(indexUrl, styleUrl, resources.code, resources.css);
}
