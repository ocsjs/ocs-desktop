/**
 * 动态自动化脚本（DynamicAutomationScript，DAS）权限引擎（PermissionEngine）。
 *
 * 双端可用（主进程安装校验 / worker RPC 检查点 / 渲染层确认弹窗文案）。
 * 设计见 .codebuddy/plans/dynamic-script-security-model.md §4。
 *
 * 与前代原型（feature/dynamic-as）的关键差异：
 * - evaluate 独立为高危权限（原型混在 page:write 里，waitForFunction 泄漏在 page:read）
 * - 默认权限收紧为 ['page:read']（原型默认含 write）
 * - 增加 hosts 域名白名单维度（goto/evaluate 等 URL 敏感方法的双重校验）
 */

import { matchHosts } from './hosts';

/** 全部合法权限声明 */
export const PERMISSIONS = [
	'page:read',
	'page:write',
	'page:evaluate',
	'network',
	'storage:cookies',
	'notify',
	'ocr'
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/**
 * 权限 → RPC 方法映射（门控面为 RPC 协议方法名，非 Playwright 原生方法）。
 * 检查点：runtime-host 在每个方法入口经 PermissionEngine.check 校验。
 */
export const PERMISSION_METHODS: Record<string, string[]> = {
	'page:read': ['page.url', 'page.title', 'page.text', 'page.attr', 'page.exists', 'page.waitFor', 'page.screenshot'],
	'page:write': ['page.goto', 'page.click', 'page.fill', 'page.press'],
	'page:evaluate': ['page.evaluate'],
	network: ['page.route'],
	'storage:cookies': ['context.cookies', 'context.addCookies'],
	notify: [],
	ocr: []
};

export interface PermissionDisplay {
	permission: string;
	label: string;
	/** 风险分级：确认弹窗展示用（high 红 / medium 橙 / low 灰） */
	risk: 'high' | 'medium' | 'low';
	description: string;
}

/** 权限展示文案（确认弹窗按 risk 分级渲染） */
export const PERMISSION_DISPLAYS: Record<Permission, Omit<PermissionDisplay, 'permission'>> = {
	'page:read': { label: '读取页面', risk: 'low', description: '读取页面文本、属性与截图' },
	'page:write': { label: '操作页面', risk: 'low', description: '点击、填写、按键与页面导航（限声明域名）' },
	'page:evaluate': { label: '执行页面脚本', risk: 'medium', description: '在页面内执行 JavaScript 表达式' },
	network: { label: '网络请求', risk: 'medium', description: '拦截或放行页面网络请求' },
	'storage:cookies': { label: 'Cookie 访问', risk: 'high', description: '读取与写入浏览器 Cookie（涉及登录会话）' },
	notify: { label: '系统通知', risk: 'low', description: '发送系统桌面通知' },
	ocr: { label: 'OCR 识别', risk: 'low', description: '调用软件内置 OCR 识别服务' }
};

/** 未声明 grant 时的默认权限（最小集） */
export const DEFAULT_GRANTS: Permission[] = ['page:read'];

/** 方法名 → 所需权限 反查表 */
const METHOD_PERMISSION_MAP: Record<string, string> = (() => {
	const map: Record<string, string> = {};
	for (const [perm, methods] of Object.entries(PERMISSION_METHODS)) {
		for (const m of methods) {
			map[m] = perm;
		}
	}
	return map;
})();

export const PermissionEngine = {
	/** 校验权限声明合法性，返回非法声明列表（空数组 = 全部合法） */
	validate(grants: string[]): string[] {
		return grants.filter((g) => !(PERMISSIONS as readonly string[]).includes(g));
	},

	/** 方法所需权限名（未收录的方法返回 undefined） */
	requiredPermission(method: string): string | undefined {
		return METHOD_PERMISSION_MAP[method];
	},

	/**
	 * 运行时权限检查（RPC 检查点核心）。
	 * @param grants 脚本声明的权限（undefined/null → 默认最小集）
	 * @param method RPC 方法名
	 * @param url 目标 URL（URL 敏感方法如 page.goto 时传入，需叠加 hosts 校验）
	 * @param hosts manifest 声明的域名白名单
	 */
	check(grants: string[] | undefined | null, method: string, url?: string, hosts?: string[]): boolean {
		const effective = grants?.length ? grants : DEFAULT_GRANTS;
		const allowed = new Set<string>();
		for (const g of effective) {
			for (const m of PERMISSION_METHODS[g] || []) {
				allowed.add(m);
			}
		}
		if (!allowed.has(method)) {
			return false;
		}
		// URL 维度：声明了 hosts 白名单时，URL 敏感方法必须命中
		if (url !== undefined && hosts !== undefined) {
			return matchHosts(url, hosts);
		}
		return true;
	},

	/** 确认弹窗展示数据（按风险降序：高危权限排前面） */
	describe(grants: string[] | undefined | null): PermissionDisplay[] {
		const effective = grants?.length ? grants : DEFAULT_GRANTS;
		const order = { high: 0, medium: 1, low: 2 };
		return effective
			.filter((g): g is Permission => (PERMISSIONS as readonly string[]).includes(g))
			.map((g) => ({ permission: g, ...PERMISSION_DISPLAYS[g] }))
			.sort((a, b) => order[a.risk] - order[b.risk]);
	}
};

// hosts 匹配器（同目录 hosts.ts 实现，此处 re-export 保持 PermissionEngine 单入口）
export { matchHosts };
