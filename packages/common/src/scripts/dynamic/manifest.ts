/**
 * 第三方动态脚本清单（ScriptManifest）类型与校验。
 *
 * 手写校验器（零依赖，与 validateConfigValue 同风格），
 * 主进程 PackageParser 与直调入口共用同一份校验。
 */
import type { Config } from '../interface';
import { PERMISSIONS, type Permission } from './permission';
import { isValidHostPattern } from './hosts';

export interface ScriptManifest {
	/** 唯一标识（安装/更新键）：小写字母/数字/短横线 */
	id: string;
	name: string;
	version: string;
	description?: string;
	author?: string;
	homepage?: string;
	icon?: string;
	/** 目标域名白名单（goto/evaluate/网络类方法的 URL 约束，至少一条） */
	hosts: string[];
	/** 权限声明，缺省 = ['page:read'] */
	grant?: Permission[];
	/** 配置项（与官方脚本 Config 体系同构） */
	configs?: Record<string, Config>;
	/** 签名字段位（v1 不强制，为商店时代预留） */
	signature?: string;
}

export type ManifestValidation = { ok: true; manifest: ScriptManifest } | { ok: false; errors: string[] };

/** 动态脚本调试运行状态（开发者工具面板查询用） */
export interface DebugRunStatus {
	running: boolean;
	manifest?: { id: string; name: string; version: string };
	startedAt?: number;
	lastResult?: { ok: boolean; error?: string; finishedAt: number };
}

const ID_PATTERN = /^[a-z0-9][a-z0-9-]{1,63}$/;
const VERSION_PATTERN = /^\d+\.\d+\.\d+(-[\w.]+)?$/;
const CONFIG_TYPES = new Set(['text', 'password', 'number', 'textarea', 'select', 'switch', 'url']);

function isPlainObject(v: unknown): v is Record<string, unknown> {
	return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** 校验 manifest 结构合法性（不执行任何代码） */
export function validateManifest(raw: unknown): ManifestValidation {
	const errors: string[] = [];
	if (!isPlainObject(raw)) {
		return { ok: false, errors: ['manifest 必须是 JSON 对象'] };
	}

	const m = raw as Record<string, unknown>;

	// id / name / version 必填
	if (typeof m.id !== 'string' || !ID_PATTERN.test(m.id)) {
		errors.push('id 必填且为小写字母/数字/短横线（2-64 位，字母开头）');
	}
	if (typeof m.name !== 'string' || !m.name.trim()) {
		errors.push('name 必填');
	}
	if (typeof m.version !== 'string' || !VERSION_PATTERN.test(m.version)) {
		errors.push('version 必填且为 x.y.z 语义化版本');
	}

	// hosts 必填且至少一条合法声明
	if (!Array.isArray(m.hosts) || m.hosts.length === 0) {
		errors.push('hosts 必填且至少声明一个目标域名');
	} else {
		for (const h of m.hosts) {
			if (typeof h !== 'string' || !isValidHostPattern(h)) {
				errors.push(`hosts 声明非法: ${String(h)}`);
			}
		}
	}

	// grant 可选但元素必须合法
	if (m.grant !== undefined) {
		if (!Array.isArray(m.grant)) {
			errors.push('grant 必须是字符串数组');
		} else {
			for (const g of m.grant) {
				if (typeof g !== 'string' || !(PERMISSIONS as readonly string[]).includes(g)) {
					errors.push(`未知的权限声明: ${String(g)}`);
				}
			}
		}
	}

	// configs 可选但每项必须为合法 Config 形态
	if (m.configs !== undefined) {
		if (!isPlainObject(m.configs)) {
			errors.push('configs 必须是对象');
		} else {
			for (const [key, cfg] of Object.entries(m.configs)) {
				if (!isPlainObject(cfg)) {
					errors.push(`configs.${key} 必须是对象`);
					continue;
				}
				if (typeof cfg.label !== 'string' || !cfg.label) {
					errors.push(`configs.${key}.label 必填`);
				}
				if (cfg.type !== undefined && !CONFIG_TYPES.has(String(cfg.type))) {
					errors.push(`configs.${key}.type 非法: ${String(cfg.type)}`);
				}
			}
		}
	}

	if (errors.length) {
		return { ok: false, errors };
	}
	return { ok: true, manifest: m as unknown as ScriptManifest };
}
