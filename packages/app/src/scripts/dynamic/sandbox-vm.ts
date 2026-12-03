/**
 * 沙盒 VM 执行器（纯函数，可单测）。
 *
 * 威胁模型（如实声明）：vm 不是安全边界。本执行器注入的宿主函数（console/timers）
 * 理论上可作为逃逸梯（`console.log.constructor('return process')()`）进入
 * 沙盒进程的 Node realm —— 这是可接受的，因为**真正的安全边界是进程隔离**：
 * 本执行器只运行在独立的沙盒 utilityProcess 内（无 electron 模块、无主进程内存、
 * 与 Playwright 会话的唯一通道是受权限门控的 RPC 端口）。
 * vm realm 的价值是防止脚本意外污染共享状态与约束默认能力面，而非对抗主动逃逸。
 *
 * 实现要点：
 * - vm.createContext 产生全新 realm（独立内建对象），无 process/require/Buffer
 * - 仅暴露脚本契约面：module/exports、page、context、configs、console、timers
 * - 异步超时经外层 Promise.race 实现（runInContext 的 timeout 只覆盖同步段）
 */
import vm from 'vm';
import type { DynamicAsPage, DynamicAsContext } from './runtime-client';

export interface SandboxExecuteOptions {
	code: string;
	dasId: string;
	page: DynamicAsPage;
	context: DynamicAsContext;
	configs: Record<string, unknown>;
	/** 运行超时（默认 5 分钟） */
	timeoutMs?: number;
	/** 脚本内 console 输出回调（带脚本 id 前缀可溯源） */
	onLog?: (level: 'log' | 'warn' | 'error', args: unknown[]) => void;
}

export class SandboxTimeoutError extends Error {
	constructor(dasId: string, timeoutMs: number) {
		super(`动态自动化脚本执行超时: ${dasId}（${timeoutMs}ms）`);
		this.name = 'SandboxTimeoutError';
	}
}

const DEFAULT_TIMEOUT = 5 * 60 * 1000;

export async function executeDynamicAsInVm(opts: SandboxExecuteOptions): Promise<void> {
	const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT;
	const onLog = opts.onLog ?? (() => undefined);

	const moduleExports: Record<string, unknown> = {};

	// vm.createContext 产生全新 realm（独立内建对象），
	// 只暴露脚本契约面：module/exports、page、context、configs、console、timers
	// （console/timers 为宿主函数注入：理论逃逸梯，见文件头威胁模型声明）
	const sandbox = vm.createContext({
		module: { exports: moduleExports },
		exports: moduleExports,
		page: opts.page,
		context: opts.context,
		configs: opts.configs,
		console: {
			log: (...args: unknown[]) => onLog('log', args),
			info: (...args: unknown[]) => onLog('log', args),
			warn: (...args: unknown[]) => onLog('warn', args),
			error: (...args: unknown[]) => onLog('error', args)
		},
		setTimeout,
		setInterval,
		clearTimeout,
		clearInterval
	});

	const compiled = new vm.Script(opts.code, { filename: `${opts.dasId}.js` });
	// 同步段（模块顶层）超时保护：防解析期死循环（不超过总运行超时）
	compiled.runInContext(sandbox, { timeout: Math.min(30 * 1000, timeoutMs) });

	// 从 sandbox 回读 module.exports 当前值（脚本可能整体重赋值：module.exports = run），
	// 两种导出形态：直接赋值为函数 / 对象解构（{ run } 或 { default }）
	const exportsResult: unknown = (sandbox as { module?: { exports?: unknown } }).module?.exports ?? moduleExports;
	let run: unknown;
	if (typeof exportsResult === 'function') {
		run = exportsResult;
	} else if (typeof exportsResult === 'object' && exportsResult !== null) {
		run =
			(exportsResult as { run?: unknown; default?: unknown }).run ?? (exportsResult as { default?: unknown }).default;
	}
	if (typeof run !== 'function') {
		throw new Error(
			`动态自动化脚本 ${opts.dasId} 未导出 run 函数（module.exports = async function run(page, configs) {...}）`
		);
	}

	// 异步执行 + 外层超时（runInContext 的 timeout 不覆盖异步段）
	await new Promise<void>((resolve, reject) => {
		const timer = setTimeout(() => reject(new SandboxTimeoutError(opts.dasId, timeoutMs)), timeoutMs);
		Promise.resolve()
			.then(() => (run as (page: DynamicAsPage, configs: Record<string, unknown>) => unknown)(opts.page, opts.configs))
			.then(() => {
				clearTimeout(timer);
				resolve();
			})
			.catch((e) => {
				clearTimeout(timer);
				reject(e instanceof Error ? e : new Error(String(e)));
			});
	});
}
