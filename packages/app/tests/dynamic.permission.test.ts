import { describe, it, expect } from 'vitest';
import { PermissionEngine, matchHosts, isValidHostPattern, validateManifest } from '@ocs-desktop/common';

describe('PermissionEngine（权限引擎）', () => {
	it('非法权限声明被列出', () => {
		expect(PermissionEngine.validate(['page:read', 'hack:all'])).toEqual(['hack:all']);
		expect(PermissionEngine.validate(['page:read', 'page:write'])).toEqual([]);
	});

	it('未声明 grant 时按最小集 page:read 判定', () => {
		expect(PermissionEngine.check(undefined, 'page.text')).toBe(true);
		expect(PermissionEngine.check(undefined, 'page.fill')).toBe(false);
		expect(PermissionEngine.check(null, 'page.goto')).toBe(false);
	});

	it('按声明权限放行/拒绝方法', () => {
		const grants = ['page:read', 'page:write'];
		expect(PermissionEngine.check(grants, 'page.fill')).toBe(true);
		expect(PermissionEngine.check(grants, 'page.evaluate')).toBe(false);
		expect(PermissionEngine.check(grants, 'context.cookies')).toBe(false);
	});

	it('URL 维度：hosts 白名单叠加校验', () => {
		const grants = ['page:write'];
		const hosts = ['example.com'];
		expect(PermissionEngine.check(grants, 'page.goto', 'https://example.com/login', hosts)).toBe(true);
		expect(PermissionEngine.check(grants, 'page.goto', 'https://attacker.com/steal', hosts)).toBe(false);
	});

	it('requiredPermission 反查', () => {
		expect(PermissionEngine.requiredPermission('page.evaluate')).toBe('page:evaluate');
		expect(PermissionEngine.requiredPermission('context.cookies')).toBe('storage:cookies');
		expect(PermissionEngine.requiredPermission('page.unknown')).toBeUndefined();
	});

	it('describe 按风险降序（高危排前）', () => {
		const displays = PermissionEngine.describe(['page:read', 'storage:cookies', 'network']);
		expect(displays[0].permission).toBe('storage:cookies');
		expect(displays[0].risk).toBe('high');
		expect(displays[1].permission).toBe('network');
		expect(displays[2].permission).toBe('page:read');
	});
});

describe('matchHosts（域名白名单匹配）', () => {
	it('精确匹配（不含子域）', () => {
		expect(matchHosts('https://example.com/a', ['example.com'])).toBe(true);
		expect(matchHosts('https://sub.example.com/a', ['example.com'])).toBe(false);
	});

	it('通配符匹配该域及全部子域', () => {
		expect(matchHosts('https://example.com/', ['*.example.com'])).toBe(true);
		expect(matchHosts('https://sub.example.com/', ['*.example.com'])).toBe(true);
		expect(matchHosts('https://a.b.example.com/', ['*.example.com'])).toBe(true);
		expect(matchHosts('https://example.com.evil.com/', ['*.example.com'])).toBe(false);
	});

	it('大小写与端口不敏感，非法 URL 拒绝', () => {
		expect(matchHosts('https://EXAMPLE.com:8443/x', ['example.com'])).toBe(true);
		expect(matchHosts('not-a-url', ['example.com'])).toBe(false);
		expect(matchHosts('', ['example.com'])).toBe(false);
	});

	it('空白名单一律拒绝', () => {
		expect(matchHosts('https://example.com/', [])).toBe(false);
	});

	it('声明格式校验', () => {
		expect(isValidHostPattern('example.com')).toBe(true);
		expect(isValidHostPattern('*.example.com')).toBe(true);
		expect(isValidHostPattern('https://example.com')).toBe(false);
		expect(isValidHostPattern('example.com/path')).toBe(false);
		expect(isValidHostPattern('')).toBe(false);
	});
});

describe('validateManifest（清单结构校验）', () => {
	const base = {
		id: 'demo-login',
		name: '示例',
		version: '1.0.0',
		hosts: ['example.com']
	};

	it('合法 manifest 通过', () => {
		const result = validateManifest({ ...base, grant: ['page:read'], configs: { username: { label: '账号' } } });
		expect(result.ok).toBe(true);
	});

	it('必填字段缺失/非法被拒', () => {
		expect(validateManifest({}).ok).toBe(false);
		expect(validateManifest({ ...base, id: 'ABC' }).ok).toBe(false);
		expect(validateManifest({ ...base, version: '1.0' }).ok).toBe(false);
		expect(validateManifest({ ...base, hosts: [] }).ok).toBe(false);
		expect(validateManifest({ ...base, hosts: ['https://example.com'] }).ok).toBe(false);
	});

	it('非法 grant 与 configs 被拒', () => {
		expect(validateManifest({ ...base, grant: ['hack:all'] }).ok).toBe(false);
		expect(validateManifest({ ...base, configs: { username: { type: 'evil' } } }).ok).toBe(false);
	});
});
