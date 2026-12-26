import { reactive } from 'vue';
import cloneDeep from 'lodash/cloneDeep';
import { bridge } from '../utils/bridge';
import type { AppStore } from '@ocs-desktop/common/web';
import { DEFAULT_APP_STORE, createDefaultRender } from '@ocs-desktop/common/web';

export type { StoreUserScript } from '@ocs-desktop/common/web';

/** 渲染进程 store 类型：由默认配置工厂自动推导，字段 JSDoc 见 createDefaultRender() */
export type WebStore = ReturnType<typeof createDefaultRender>;

/** 渲染进程默认值兜底（仅纯浏览器宿主 bridge 降级时使用；桌面端由主进程补全设置） */
export const DEFAULT_RENDER = createDefaultRender();
DEFAULT_RENDER.state.height = document.documentElement.clientHeight;

/** 响应式空壳（import 方持同引用；桌面端 initStore 就绪后就地引用主进程结果）。
 *  cloneDeep 与 DEFAULT_APP_STORE 默认单例解耦，避免浏览器宿主下的就地修改污染默认值 */
const _store = cloneDeep({
	...DEFAULT_APP_STORE,
	render: DEFAULT_RENDER
}) as AppStore & { render: WebStore };

/**
 * 异步初始化 store：main.ts 在 createApp().mount() 前 await。
 * 默认值合并、render 解密与历史迁移均由主进程 getStore() 完成，渲染端只做引用。
 */
export async function initStore() {
	const disk = await bridge.electronStore.get();
	if (disk) {
		Object.assign(_store, disk);
	}
}

/** 数据存储对象 */
export const store: AppStore & { render: WebStore } = reactive(_store);

/**
 * 开发者会话状态（非持久化）：独立于 store，不经过 saveStore 写入 config.json，
 * 因此软件重启后自动恢复默认值。用于「开发者设置」卡片的显隐控制
 * （左上角「工具 → 开发者工具」点击后置为 true）。
 */
export const devSession = reactive({
	/** 是否显示设置页的「开发者设置」卡片 */
	enabled: false
});

/** 会话级 UI 跳转请求（跨组件触发，不持久化，消费方读后复位） */
export const uiSession = reactive({
	/** 请求设置页切换到「应用中心」并自动打开「其他拓展加载方法」弹窗 */
	appCenterGuide: false
});

console.log('store', store);
// @ts-ignore
window.store = store;

/** 根目录 */
export const files = reactive<File[]>([]);

/** 打开的文件 */
export const openedFiles = reactive(new Map<string, File>());
