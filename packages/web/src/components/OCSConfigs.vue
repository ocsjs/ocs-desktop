<!-- eslint-disable max-len -->
<!-- eslint-disable vue/no-v-text-v-html-on-component -->
<template>
	<div class="ocs-configs-root">
		<template v-if="state.err">
			<div class="d-inline-block p-5 w-100">
				<a-result
					title="OCS 配置加载失败"
					:subtitle="'原因：' + state.err"
					status="error"
				>
					<template #extra>
						<a-space>
							<a-button
								v-if="!state.needsReload"
								type="primary"
								@click="retryOCS"
							>
								重试
							</a-button>
							<a-button
								v-else
								type="primary"
								:loading="state.reloading"
								@click="reloadRenderer(false)"
							>
								重新加载在线版本
							</a-button>
							<a-button
								v-if="state.needsReload && state.cacheAvailable && state.runtimeSource !== 'cache'"
								:loading="state.reloading"
								@click="reloadRenderer(true)"
							>
								使用上次可用版本
							</a-button>
						</a-space>
					</template>
				</a-result>
			</div>
		</template>
		<template v-else-if="state.loading">
			<div class="p-5 text-center">
				<a-spin tip="正在获取最新OCS配置..." />
			</div>
		</template>

		<template v-else>
			<div class="bg-white pb-2 ocs-configs-bar">
				<a-alert
					v-if="state.warning"
					type="warning"
					class="mb-2"
				>
					{{ state.warning }}
				</a-alert>
				<a-alert class="mb-2">
					<span
						v-html="
							t(
								'setting_ocs_sync_notes',
								'选择不同平台进行脚本设置，然后开启同步即可全浏览器应用相同OCS脚本设置 <br /> 如果只有单个浏览器，则无需配置，直接前往浏览器设置即可。'
							)
						"
					></span>
				</a-alert>
			</div>
			<!-- 侧边栏（项目列表）+ 手风琴配置列表 左右布局：脚本较多时不受横向空间限制 -->
			<div class="ocs-configs-body">
				<div class="ocs-project-sider">
					<div
						v-for="project of state.projects
							.filter((p) => !state.hidden_projects.includes(p.name))
							.sort((a, b) => (a.name === state.pin_projects ? -1 : 1))"
						:key="project.name"
						class="ocs-project-item"
						:class="{ active: AppStore.render.setting.ocs.currentProjectName === project.name }"
						@click="AppStore.render.setting.ocs.currentProjectName = project.name"
					>
						{{ project.name }}
					</div>
				</div>
				<div id="ocs-browser-configs">
					<!-- 手风琴模式展示脚本设置（替代原 $modal.simple 弹窗，交互更快且无大小限制） -->
					<a-collapse
						v-model:active-key="state.activeKey"
						accordion
						@change="onActiveScriptChange"
					>
						<a-collapse-item
							v-for="script of visibleScripts"
							:key="script.namespace"
							:header="script.name"
							@mouseenter="preRenderScriptPanel(script.namespace)"
						>
							<div
								:ref="(el) => setPanelHost(el, script.namespace)"
								class="ocs-script-panel"
							></div>
						</a-collapse-item>
					</a-collapse>
				</div>
			</div>
			<!--
				easy-us 内部元素（脚本弹窗/消息/提示）的 Shadow DOM 挂载点。
				置于滚动容器外、组件根节点下：根节点的 transform 建立了 fixed 定位包含块，
				脚本注入的遮罩/弹窗被限定在本组件区域内，不覆盖窗口标题栏。
			-->
			<div
				ref="shadowHostEl"
				class="ocs-elements-host"
			></div>
		</template>
	</div>
</template>

<script setup lang="ts">
import {
	onMounted,
	nextTick,
	onActivated,
	reactive,
	watch,
	ref,
	computed,
	markRaw,
	WatchStopHandle,
	onDeactivated,
	onUnmounted
} from 'vue';
import { Status } from '../utils/statusBar';
import { bridge } from '../utils/bridge';
import { store as AppStore } from '../store/index';
import { t } from '../utils/langs';
import { themeState } from '../utils';
import { OCS_SCRIPT_RESOURCES } from '@ocs-desktop/common/web';
import type { Project } from 'easy-us';
import {
	loadOCSRuntimeResources,
	readOCSRuntimeCache,
	saveOCSRuntimeCache,
	type OCSRuntimeResources
} from '../utils/ocs-runtime';

type EasyUSRuntime = typeof import('easy-us');
type OCSRuntime = {
	EasyUS: EasyUSRuntime;
	definedProjects: () => Project[];
	$elements: EasyUSRuntime['$elements'];
};

const RUNTIME_PREFERENCE_KEY = 'ocs-configs:runtime-preference';

const props = defineProps<{
	store: object;
}>();

const store = ref(props.store);

const emits = defineEmits<{
	(e: 'update:store', val: object): void;
	(e: 'update:project', val: Project[]): void;
	(e: 'loading'): void;
	(e: 'loaded'): void;
	(e: 'error', err: string): void;
}>();

const state = reactive({
	css: '',
	/** 是否加载 */
	loading: false,
	/** 是否报错 */
	err: '',
	/** 缓存降级及恢复提示 */
	warning: '',
	/** 当前运行时来源 */
	runtimeSource: undefined as 'network' | 'cache' | undefined,
	/** 已执行过远程代码时，必须通过重载获得干净全局环境 */
	needsReload: false,
	cacheAvailable: false,
	reloading: false,
	/** 当前选中的 ocs project */
	projects: [] as Project[],
	watchStopHandle: undefined as WatchStopHandle | undefined,
	hidden_projects: ['后台'],
	pin_projects: '通用',
	hidden_scripts: ['common.online-search', 'common.work-results'],
	/** 手风琴当前展开的脚本 namespace（arco Collapse 即使手风琴模式也使用数组） */
	activeKey: [] as (string | number)[]
});

/** 当前项目下可配置的脚本列表 */
const visibleScripts = computed(() => {
	const project = state.projects.find((p) => p.name === AppStore.render.setting.ocs.currentProjectName);
	if (!project) {
		return [] as any[];
	}
	const list = [] as any[];
	for (const key in project.scripts) {
		if (Object.prototype.hasOwnProperty.call(project.scripts, key)) {
			const script = project.scripts[key];

			if (script.namespace && state.hidden_scripts.includes(script.namespace)) {
				continue;
			}

			const { notes, ...otherConfigs } = script.configs || {};

			if (
				script.namespace &&
				// 如果没有配置项，则不显示
				Object.keys(otherConfigs).filter((k) => otherConfigs[k].label !== undefined).length &&
				!script.hideInPanel
			) {
				list.push(script);
			}
		}
	}
	return list;
});

/** 切换侧边栏项目延迟展开的定时器 */
let expandTimer: ReturnType<typeof setTimeout> | undefined;

/** 切换项目时延迟 200ms 自动展开第一项配置（避免频繁切换时的渲染抖动） */
watch(
	() => [AppStore.render.setting.ocs.currentProjectName],
	() => {
		clearTimeout(expandTimer);
		expandTimer = setTimeout(expandFirstScript, 200);
	}
);

/** 自动展开当前项目的第一项配置（先挂载面板再展开，保证展开动画测量到完整高度） */
function expandFirstScript() {
	const first = visibleScripts.value[0];
	if (!first?.namespace) {
		state.activeKey = [];
		return;
	}
	mountScriptPanel(first.namespace);
	state.activeKey = [first.namespace];
}

/** 主题变化时切换 Shadow DOM 暗色类 */
watch(
	() => themeState.dark,
	(dark) => wrapper?.classList.toggle('ocs-dark', dark)
);

/** 配置是否被修改过（离开界面时据此提示已同步） */
let configDirty = false;
/** 首次加载是否完成（加载期的内部写入不视为用户修改） */
let initialized = false;

/**
 * 深度监听 ocs store：检测到任何 set 更改（配置被修改）时，
 * 自动开启 OCS 配置同步（等同于按下「同步配置到各浏览器」按钮），并记录脏标记。
 */
state.watchStopHandle = watch(
	store,
	() => {
		// 初始化在临时副本上进行；真实 store 仅在完整成功后提交一次。
		if (!initialized) {
			return;
		}
		emits('update:store', store.value);
		configDirty = true;
		if (!AppStore.render.setting.ocs.openSync) {
			AppStore.render.setting.ocs.openSync = true;
		}
	},
	{ deep: true }
);

/** 离开脚本配置界面时：若本次有配置修改，通过 StatusBar 提示配置已同步 */
function notifySyncedOnLeave() {
	if (configDirty) {
		Status.success(t('setting_ocs_config_synced_tip', '检测到配置修改，已自动同步 OCS 脚本配置'));
		configDirty = false;
	}
}

let wrapper = null as HTMLElement | null;
let root = null as ShadowRoot | null;
let activeRuntime: OCSRuntime | undefined;
/** easy-us 内部元素根节点的宿主元素 */
const shadowHostEl = ref<HTMLElement>();

/** 手风琴内容区的面板挂载点（namespace -> host div） */
const panelHosts = new Map<string, HTMLElement>();

function setPanelHost(el: any, namespace?: string) {
	if (!namespace) {
		return;
	}
	if (el) {
		panelHosts.set(namespace, el as HTMLElement);
	} else {
		panelHosts.delete(namespace);
	}
}

function onActiveScriptChange(key: string | number | (string | number)[] | undefined) {
	const namespace = Array.isArray(key) ? key[0] : key;
	if (namespace) {
		// 同步挂载：内容区是 v-show 提前渲染的，宿主已存在；
		// 必须在展开动画测量高度（onEnter scrollHeight）前就位，否则会先测到空内容高度再跳变
		mountScriptPanel(String(namespace));
	}
}

/** 面板样式（OCS 完整样式 + 覆盖样式），每次创建新节点以便在 Shadow DOM 间移动 */
function createPanelStyles() {
	// OCS 完整样式
	const style = document.createElement('style');
	style.textContent = state.css;
	// 覆盖样式：去除阴影/缩放；标题由手风琴头部展示，隐藏面板自带分隔符标题
	const overrides = document.createElement('style');
	overrides.textContent = [
		'script-panel-element { box-shadow: none; resize: none; color: #2e2e2e; }',
		// 标题由手风琴头部展示，隐藏面板自带分隔符标题
		'script-panel-element > .separator { display: none; }',
		// 禁用面板子元素 fade-in 入场动画（OCS 样式 script-panel-element > div { animation: fade-in 0.3s }），避免展开时内容延迟出现
		'script-panel-element > div, script-panel-link { animation: none !important; }'
	].join('\n');
	return [style, overrides];
}

/** 创建脚本设置面板（每次新建，保证配置项为最新状态） */
function createScriptPanel(namespace: string) {
	const script = visibleScripts.value.find((s) => s.namespace === namespace);
	if (!script) {
		return undefined;
	}
	const EUS = activeRuntime?.EasyUS;
	if (!EUS) {
		return undefined;
	}
	const { $ui, $store } = EUS;
	return $ui.scriptPanel(script, $store) as unknown as HTMLElement;
}

/** hover 时预渲染：直接挂载进真实宿主（内容区 v-show 提前渲染，宿主始终存在），点击展开时高度已就位 */
function preRenderScriptPanel(namespace?: string) {
	if (namespace) {
		mountScriptPanel(namespace);
	}
}

/**
 * 挂载脚本设置面板到独立的 Shadow DOM 中（每次新建，保证配置项为最新状态）。
 * OCS 样式表含全局选择器（ul/a/.card 等），直接注入 document 会污染软件自身样式，
 * 因此每个面板使用独立 ShadowRoot 隔离样式。
 */
function mountScriptPanel(namespace: string) {
	const host = panelHosts.get(namespace);
	if (!host) {
		return;
	}
	// hover 已渲染过则跳过，避免重复创建
	if (host.shadowRoot?.querySelector('script-panel-element')) {
		return;
	}
	const panel = createScriptPanel(namespace);
	if (!panel) {
		return;
	}
	const shadow = host.shadowRoot || host.attachShadow({ mode: 'open' });
	shadow.replaceChildren(...createPanelStyles(), panel);
}

/**
 * 挂载 easy-us 内部元素根节点（脚本弹窗/消息等会渲染到此 Shadow DOM）。
 * 优先挂载到设置页全局宿主 #ocs-elements-host（.setting-layout 的 transform 包含块
 * 使弹窗/遮罩覆盖整个设置界面并随窗口宽度自适应）；不存在时回退到组件内宿主。
 */
function mountShadowWrapper() {
	const host = document.querySelector('#ocs-elements-host') ?? shadowHostEl.value;
	if (!host || !wrapper) {
		return;
	}
	if (wrapper.parentElement !== host) {
		(host as HTMLElement).appendChild(wrapper);
	}
	wrapper.classList.toggle('ocs-dark', themeState.dark);
}

/**
 * OCS/EUS 脚本执行：executeJavaScript 会等待脚本完成值（async IIFE 场景可能永久 pending），
 * 施加独立超时防止面板永久卡在「正在获取最新OCS配置」；
 * 超时后脚本顶层同步代码已执行（UMD 全局对象已挂载），不影响后续初始化。
 */
async function executeScript(code: string, name: string) {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<never>((resolve, reject) => {
		timer = setTimeout(() => reject(new Error(`${name} 执行超时（15s）`)), 15 * 1000);
	});
	try {
		await Promise.race([bridge.webContents.executeJavaScript(code), timeout]);
	} finally {
		clearTimeout(timer);
	}
}

/**
 * 加载期间清扫误入 document.body 的 .modal-wrapper 全屏遮罩：
 * OCS/EUS 脚本执行期间若在 $elements.root 指派前触发弹窗（公告/提示等），
 * 遮罩（position:fixed 全屏半透明）会挂到 body，导致界面可见但完全无法点击。
 */
function watchStrayModalMasks() {
	const remove = () => document.querySelectorAll('.modal-wrapper').forEach((el) => el.remove());
	const observer = new MutationObserver(remove);
	observer.observe(document.body, { childList: true, subtree: false });
	remove();
	return () => {
		remove();
		observer.disconnect();
	};
}

function cloneConfig(config: object): Record<string, any> {
	return JSON.parse(JSON.stringify(config));
}

/** 原地替换配置，保留 Vue 与父组件持有的对象引用。 */
function replaceConfig(target: object, source: Record<string, any>) {
	const record = target as Record<string, any>;
	for (const key of Object.keys(record)) {
		delete record[key];
	}
	for (const key of Object.keys(source)) {
		Object.defineProperty(record, key, { value: source[key], writable: true, enumerable: true, configurable: true });
	}
}

function consumeRuntimePreference() {
	try {
		const preference = sessionStorage.getItem(RUNTIME_PREFERENCE_KEY);
		sessionStorage.removeItem(RUNTIME_PREFERENCE_KEY);
		return preference === 'cache';
	} catch {
		return false;
	}
}

function assertOCSRuntime(value: any): asserts value is OCSRuntime {
	const EUS = value?.EasyUS;
	const capabilities: [string, boolean][] = [
		['OCS.definedProjects', typeof value?.definedProjects === 'function'],
		['OCS.$elements', typeof value?.$elements === 'object'],
		['OCS.EasyUS', typeof EUS === 'object' && EUS !== null],
		['EasyUS.$elements', typeof EUS?.$elements === 'object'],
		['EasyUS.$store', typeof EUS?.$store === 'object'],
		['EasyUS.$ui.scriptPanel', typeof EUS?.$ui?.scriptPanel === 'function'],
		['EasyUS.h', typeof EUS?.h === 'function'],
		['EasyUS.definedCustomElements', Array.isArray(EUS?.definedCustomElements)],
		['EasyUS.MemoryStoreProvider._source', typeof EUS?.MemoryStoreProvider?._source === 'object'],
		['EasyUS.$.createConfigProxy', typeof EUS?.$?.createConfigProxy === 'function'],
		['EasyUS.$.loadCustomElements', typeof EUS?.$?.loadCustomElements === 'function']
	];
	const missing = capabilities.filter(([, valid]) => !valid).map(([name]) => name);
	if (missing.length) {
		throw new Error(`OCS 运行时能力不完整：${missing.join('、')}`);
	}
}

async function hasRuntimeCache(indexUrl: string, styleUrl: string) {
	try {
		return Boolean(await readOCSRuntimeCache(indexUrl, styleUrl));
	} catch {
		return false;
	}
}

/** 执行过候选代码后只能在新 renderer 中切换版本，避免全局对象和 Custom Elements 交叉污染。 */
async function reloadRenderer(preferCache: boolean) {
	if (state.reloading) return;
	state.reloading = true;
	try {
		if (preferCache) {
			sessionStorage.setItem(RUNTIME_PREFERENCE_KEY, 'cache');
		} else {
			sessionStorage.removeItem(RUNTIME_PREFERENCE_KEY);
		}
		await bridge.webContents.reload();
	} catch (error) {
		state.reloading = false;
		state.err = `重新加载失败：${String(error)}`;
	}
}

function retryOCS() {
	if (state.needsReload) {
		reloadRenderer(false);
	} else {
		loadOCS();
	}
}

let loadPromise: Promise<void> | undefined;

function loadOCS(): Promise<void> {
	if (initialized || state.reloading) return Promise.resolve();
	if (!loadPromise) {
		loadPromise = performOCSLoad().finally(() => {
			loadPromise = undefined;
		});
	}
	return loadPromise;
}

async function performOCSLoad() {
	const indexUrl = AppStore.scriptResources.index || OCS_SCRIPT_RESOURCES.index;
	const styleUrl = OCS_SCRIPT_RESOURCES.style;
	let snapshot: Record<string, any> = {};
	let draft: Record<string, any> = {};
	let resources: OCSRuntimeResources | undefined;
	let executionAttempted = false;
	let committed = false;

	state.loading = true;
	state.err = '';
	state.warning = '';
	state.cacheAvailable = false;
	state.needsReload = false;
	state.runtimeSource = undefined;
	initialized = false;
	emits('loading');
	const stopMaskWatch = watchStrayModalMasks();

	try {
		snapshot = cloneConfig(store.value);
		draft = cloneConfig(store.value);
		// 原生 DOM 预建隔离根节点，不再为了创建节点而提前加载另一份 easy-us。
		wrapper = wrapper || document.createElement('div');
		root = root || wrapper.attachShadow({ mode: 'closed' });

		resources = await loadOCSRuntimeResources(indexUrl, styleUrl, consumeRuntimePreference());
		state.runtimeSource = resources.source;
		if (resources.source === 'cache') {
			const time = resources.cachedAt ? `（缓存时间：${new Date(resources.cachedAt).toLocaleString()}）` : '';
			state.warning = `当前使用上次可用缓存${time}；配置同步功能仍可使用。`;
		}

		if ((globalThis as any).OCS === undefined) {
			console.log('[OCSConfigs] 加载同源 OCS/EasyUS 运行时...');
			executionAttempted = true;
			await executeScript(resources.code, 'OCS 脚本');
		}

		const OCS = (globalThis as any).OCS;
		assertOCSRuntime(OCS);
		activeRuntime = OCS;
		const EUS = OCS.EasyUS;
		// 兼容仍读取全局 EUS 的 OCS 代码，但别名必须指向同一个模块对象。
		(globalThis as any).EUS = EUS;
		EUS.$elements.root = root;
		OCS.$elements.root = root;
		state.css = resources.css;

		const { MemoryStoreProvider, definedCustomElements, h, $ } = EUS;
		if (root.childNodes.length === 0) {
			root.append(h('style', state.css));
			root.append(
				h(
					'style',
					['modal-element {', '	max-width: 800px !important;', '	overflow: overlay;', '	max-height: 80vh;', '}'].join('\n')
				)
			);
		}

		console.log('[OCSConfigs] 初始化配置面板...');
		$.loadCustomElements(definedCustomElements as { new (): HTMLElement }[]);
		// 先绑定临时副本，远程运行时的默认值写回和配置代理初始化不得污染真实配置。
		MemoryStoreProvider._source.store = draft;

		// 项目对象交给 easy-us 管理，禁止 Vue 深度代理引发配置代理读/写回声和界面冻结。
		const projects = OCS.definedProjects();
		if (!Array.isArray(projects) || projects.length === 0) {
			throw new Error('OCS.definedProjects() 未返回可用项目');
		}
		state.projects = markRaw(projects);
		emits('update:project', state.projects as Project[]);

		for (const project of state.projects) {
			for (const key in project.scripts) {
				if (Object.prototype.hasOwnProperty.call(project.scripts, key)) {
					const script = project.scripts[key];
					script.cfg = Object.keys(script.cfg || {}).length === 0 ? $.createConfigProxy(script) : script.cfg;
				}
			}
		}

		const preferred = state.projects.find((p) => p.name === state.pin_projects);
		AppStore.render.setting.ocs.currentProjectName = (preferred || state.projects[0]).name;

		// 先渲染真实面板作为冒烟检查，通过后才提交配置并更新 Last Known Good。
		state.loading = false;
		await nextTick();
		mountShadowWrapper();
		expandFirstScript();
		const first = visibleScripts.value[0];
		if (first?.namespace) {
			const host = panelHosts.get(first.namespace);
			if (!host?.shadowRoot?.querySelector('script-panel-element')) {
				throw new Error(`配置面板冒烟渲染失败：${first.namespace}`);
			}
		}

		// 从首次修改真实 store 起就允许 catch 恢复快照，覆盖提交中途异常。
		committed = true;
		replaceConfig(store.value, draft);
		MemoryStoreProvider._source.store = store.value;
		// 等待本次提交触发的 Vue watcher 在 initialized=false 下排空，避免默认值写回误开同步。
		await nextTick();
		initialized = true;
		emits('update:store', store.value);

		try {
			await saveOCSRuntimeCache(indexUrl, styleUrl, resources);
		} catch (cacheError) {
			// 缓存不可写不应让已经可用的配置界面进入错误态。
			console.warn('[OCSConfigs] 上次可用缓存写入失败', cacheError);
		}
	} catch (error) {
		if (committed) {
			replaceConfig(store.value, snapshot);
		}
		initialized = false;
		activeRuntime = undefined;
		state.projects = [];
		state.css = '';
		state.err = error instanceof Error ? error.message : String(error);
		state.needsReload = executionAttempted || Boolean((globalThis as any).OCS);
		state.cacheAvailable = await hasRuntimeCache(indexUrl, styleUrl);
		emits('update:project', []);
		console.error('[OCSConfigs] 配置运行时初始化失败', error);
		emits('error', state.err);
	} finally {
		state.loading = false;
		stopMaskWatch();
		emits('loaded');
	}
}

onMounted(() => {
	nextTick(() => {
		loadOCS();
	});
});

onActivated(() => {
	nextTick(() => {
		loadOCS();
	});
});

onDeactivated(() => {
	// 注意：不能在此停止 store 的 watch（update:store 回传链路）——
	// keep-alive 失活后 watch 停止且 onActivated 不重建，会导致配置修改永久不再回传父组件
	clearTimeout(expandTimer);
	// 路由级离开设置界面（keep-alive 失活）
	notifySyncedOnLeave();
});

onUnmounted(() => {
	// 设置页内切换子菜单（脚本配置面板被卸载）
	notifySyncedOnLeave();
});
</script>

<style scoped lang="less">
/**
 * 组件根节点：transform 建立 fixed 定位包含块（兜底）。
 * 弹窗遮罩正常挂载在设置页全局宿主（pages/setting/index.vue #ocs-elements-host，
 * 覆盖整个设置界面）；该宿主不存在时回退到本组件内，同样不覆盖窗口标题栏。
 */
.ocs-configs-root {
	position: relative;
	transform: translateZ(0);
}

/** 侧边栏 + 手风琴列表左右布局 */
.ocs-configs-body {
	display: flex;
	gap: 12px;
	height: calc(100% - 64px);
}

/** 项目侧边栏：纵向排列，不受横向空间限制 */
.ocs-project-sider {
	width: 110px;
	flex-shrink: 0;
	overflow-y: auto;
	display: flex;
	flex-direction: column;
	gap: 4px;
	padding-right: 8px;
	border-right: 1px solid var(--color-neutral-2, #eceef1);
}

.ocs-project-item {
	padding: 8px 12px;
	border-radius: 6px;
	cursor: pointer;
	font-size: 13px;
	color: var(--theme-text-color-secondary, #4e5969);
	user-select: none;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;

	&:hover {
		background-color: var(--theme-hover-bg, #f2f3f5);
	}

	&.active {
		background-color: rgb(var(--primary-1));
		color: var(--theme-primary-color, rgb(var(--primary-6)));
		font-weight: 500;
	}
}

#ocs-browser-configs {
	flex: 1;
	min-width: 0;
	overflow: overlay;
}

/** 暗色模式：配置栏背景与侧边栏适配 */
body[arco-theme='dark'] {
	.ocs-configs-bar {
		background-color: #2c2c2c !important;
	}

	.ocs-project-sider {
		border-right-color: #4b4848;
	}

	.ocs-script-collapse {
		:deep(.arco-collapse-item) {
			border-color: #4b4848;
			background-color: #2c2c2c;
		}
	}
}

.ocs-script-panel {
	border-radius: 12px;
}

:deep(.arco-collapse-item-content) {
	background-color: white;
	padding-right: 0px;
	padding-left: 0px;
}
</style>
