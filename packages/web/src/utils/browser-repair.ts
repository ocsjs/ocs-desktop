import { h, ref } from 'vue';
import { Message, Modal } from '@arco-design/web-vue';
import { store } from '../store';
import { bridge } from './bridge';
import { onRendererEvent } from './ipc';

/**
 * 内置浏览器（Chrome for Testing）损坏检测与修复引导。
 *
 * 背景：部分杀毒软件会误删/隔离内置浏览器目录内的关键文件（resources.pak、
 * icudtl.dat、locales/*.pak 等），chrome.exe 仍存在但界面/内部页面全部损坏
 * （chrome:// 页面渲染出 loadTimeDataRaw 原始 JS），仅靠「文件存在」无法发现。
 *
 * 两个入口：
 * - ensureBuiltinChromeHealthy()：启动浏览器前调用（env-bootstrap），损坏时弹窗引导修复，
 *   修复成功则继续启动，用户取消则中断启动；
 * - handleBuiltinChromeLaunchFailure()：启动失败后调用（process.ts browser-closed），
 *   复检损坏则引导修复，修复成功后自动重新启动浏览器。
 */

/** 判断给定路径是否为软件内置浏览器可执行文件路径（跨平台，分隔符/大小写归一化比较） */
export async function isBuiltinChromePath(executablePath?: string): Promise<boolean> {
	if (!executablePath) return false;
	try {
		const platform = await bridge.methods.getPlatform();
		const segments =
			platform === 'win32'
				? ['chrome.exe']
				: platform === 'darwin'
				? ['Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing']
				: ['chrome'];
		const builtinPath = await bridge.path.join(store.paths['user-data-path'], 'bin', 'chrome', 'chrome', ...segments);
		// Windows 路径大小写不敏感且两种分隔符并存，统一归一化后比较
		const normalize = (p: string) =>
			p
				.replace(/[\\/]+/g, '/')
				.replace(/\/+$/, '')
				.toLowerCase();
		return normalize(executablePath) === normalize(builtinPath);
	} catch {
		return false;
	}
}

/** 执行修复：删除损坏文件并重新下载安装，完成后更新设置中的浏览器路径 */
async function doRepairBuiltinChrome(): Promise<boolean> {
	const progressText = ref('正在删除损坏的内置浏览器文件...');
	// Modal 服务不支持 update content，用响应式 ref + 渲染函数实现进度更新（同 OCR 安装弹窗）
	const modal = Modal.info({
		title: '正在修复内置浏览器',
		content: () => h('div', progressText.value),
		footer: false,
		closable: false,
		maskClosable: false
	});
	const offProgress = onRendererEvent('builtin-chrome-install-progress', (progress) => {
		if (progress?.message) progressText.value = progress.message;
	});
	try {
		const executablePath: string = await bridge.methods.repairBuiltinChrome();
		store.render.setting.launchOptions.executablePath = executablePath;
		Message.success('内置浏览器修复完成');
		return true;
	} catch (e: any) {
		Message.error('内置浏览器修复失败：' + (e?.message || String(e)));
		return false;
	} finally {
		offProgress();
		modal.close();
	}
}

/** 并发启动共享同一修复确认弹窗（批量启动时不重复弹） */
let repairPromptInflight: Promise<boolean> | null = null;

/** 弹出损坏确认框，用户确认后执行修复。resolve 结果 = 修复是否成功（取消视为失败） */
function confirmAndRepair(detail?: string): Promise<boolean> {
	if (!repairPromptInflight) {
		repairPromptInflight = new Promise<boolean>((resolve) => {
			Modal.warning({
				title: '检测到内置浏览器文件损坏',
				content: () =>
					h('div', { style: 'white-space: pre-line; line-height: 1.8' }, [
						'内置浏览器（Chrome for Testing）的关键文件已损坏或丢失，常见原因是杀毒软件误删/隔离了浏览器文件。' +
							(detail ? `\n\n损坏详情：${detail}` : '') +
							'\n\n修复将删除并重新下载安装内置浏览器（约 150MB）。' +
							'\n建议修复后将软件数据目录加入杀毒软件白名单，避免再次被破坏。'
					]),
				okText: '立即修复',
				cancelText: '取消',
				maskClosable: false,
				onOk: async () => {
					resolve(await doRepairBuiltinChrome());
				},
				onCancel: () => resolve(false)
			});
		}).finally(() => {
			repairPromptInflight = null;
		});
	}
	return repairPromptInflight;
}

/**
 * 启动前检查：当前浏览器为内置浏览器且文件损坏时引导修复。
 * @returns 是否可以继续启动（修复成功 / 非内置浏览器 / 文件完整）
 */
export async function ensureBuiltinChromeHealthy(): Promise<boolean> {
	if (!(await isBuiltinChromePath(store.render.setting.launchOptions.executablePath))) {
		return true;
	}
	const result = await bridge.methods.checkBuiltinChromeIntegrity();
	if (result.status === 'corrupted') {
		return await confirmAndRepair(result.detail);
	}
	// missing（浏览器未安装）由环境补全的安装流程处理，此处不拦截
	return true;
}

/**
 * 启动失败后的损坏复检（浏览器进程秒退场景）：确认为文件损坏则引导修复，
 * 修复成功后自动重新启动浏览器。
 * @param browser 具备 launch 方法的浏览器实体（结构类型，避免循环依赖）
 */
export async function handleBuiltinChromeLaunchFailure(browser: { launch(): Promise<unknown> }): Promise<void> {
	try {
		if (!(await isBuiltinChromePath(store.render.setting.launchOptions.executablePath))) {
			return;
		}
		const result = await bridge.methods.checkBuiltinChromeIntegrity();
		if (result.status !== 'corrupted') {
			// 文件完整：启动失败另有原因（资源不足/参数问题等），stderr 通知链路已告知用户
			return;
		}
		if (await confirmAndRepair(result.detail)) {
			await browser.launch();
		}
	} catch (e) {
		console.warn('[browser-repair] 启动失败后的损坏检测异常：', e);
	}
}
