/**
 * hosts 域名白名单匹配器（动态自动化脚本（DAS）URL 约束）。
 *
 * 规则（对齐 Chrome Extension match pattern 语义）：
 * - 'example.com'：精确匹配该域（不含子域）
 * - '*.example.com'：匹配该域及其全部子域（example.com、sub.example.com）
 * - 比较一律小写化；URL 无法解析时拒绝（宁可误判不可漏判）
 */

/** 校验 hosts 声明项格式是否合法 */
export function isValidHostPattern(pattern: string): boolean {
	if (!pattern || pattern.includes('/') || pattern.includes(':')) return false;
	const bare = pattern.startsWith('*.') ? pattern.slice(2) : pattern;
	return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i.test(bare);
}

/** 目标 URL 是否命中 hosts 白名单（白名单为空数组时一律拒绝） */
export function matchHosts(url: string, hosts: string[]): boolean {
	let hostname: string;
	try {
		hostname = new URL(url).hostname.toLowerCase();
	} catch {
		return false;
	}
	if (!hostname) return false;
	return hosts.some((raw) => {
		const pattern = String(raw).toLowerCase();
		if (pattern.startsWith('*.')) {
			const bare = pattern.slice(2);
			return hostname === bare || hostname.endsWith('.' + bare);
		}
		return hostname === pattern;
	});
}
