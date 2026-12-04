<template>
	<div>
		<a-input-search
			v-model="state.search"
			size="small"
			class="mb-2"
			placeholder="输入脚本名搜索"
			:disabled="state.loading || !!state.error"
		/>

		<div
			v-if="state.loading"
			class="p-5 text-center"
		>
			<a-spin tip="正在加载自动化程序..." />
		</div>
		<a-result
			v-else-if="state.error"
			status="error"
			title="自动化程序加载失败"
			:subtitle="state.error"
		>
			<template #extra>
				<a-button
					type="primary"
					@click="loadRawScripts"
				>
					重新加载
				</a-button>
			</template>
		</a-result>
		<CommonSelector
			v-else
			ref="commonSelectorRef"
			:selected="props.automationScripts.map((s) => ({ key: s.dasId ? 'das:' + s.dasId : s.name, ...s }))"
			:multiple="props.multiple"
			:groups="scriptGroups"
			@select="onConfirm"
		>
			<template #content="{ item: script }">
				<!-- 第三方程序：上下两行（第一行 名字+卸载按钮；第二行 标签+配置信息） -->
				<div
					v-if="script.dasManifest"
					class="das-item"
				>
					<a-tooltip>
						<template #content>
							<div>动态自动化脚本（DAS） · v{{ script.dasManifest.version }}</div>
							<div v-if="script.dasManifest.author">作者：{{ script.dasManifest.author }}</div>
							<div v-if="script.dasManifest.description">{{ script.dasManifest.description }}</div>
							<div v-if="script.dasManifest.homepage">主页：{{ script.dasManifest.homepage }}</div>
							<div>目标域名：{{ (script.dasManifest.hosts || []).join('、') }}</div>
							<div>声明权限：{{ dasPermissionLabels(script.dasManifest) }}</div>
							<div>运行方式：{{ runAtLabel(script.dasManifest['run-at']) }}</div>
						</template>

						<div>
							<div class="d-flex align-items-center gap-2 justify-content-between">
								<div class="d-flex gap-2 align-items-center">
									<img
										v-if="script.icon && !failedIcons.has(script.icon)"
										:src="iconUrl(script.icon)"
										class="script-icon"
										@error="script.icon && failedIcons.add(script.icon)"
									/>
									<GlobeIcon
										v-else
										:size="18"
										class="script-icon-fallback"
									/>
									<b> {{ script.name }} </b>

									<!-- 运行方式 -->
									<a-tooltip
										:content="runAtDescription(script.dasManifest['run-at'])"
										position="top"
									>
										<a-tag
											size="small"
											color="arcoblue"
										>
											{{ runAtLabel(script.dasManifest['run-at']) }}
										</a-tag>
									</a-tooltip>
								</div>

								<!-- 卸载入口（点击不触发选中） -->
								<a-popconfirm
									content="确定卸载该第三方程序吗？将删除程序文件，并从所有浏览器的自动化程序中移除。"
									ok-text="卸载"
									cancel-text="取消"
									@ok="uninstallThirdParty(script)"
								>
									<a-button
										size="mini"
										type="text"
										status="danger"
										@click.stop
									>
										卸载
									</a-button>
								</a-popconfirm>
							</div>
						</div>
					</a-tooltip>

					<div class="das-item-tags">
						<!-- 声明权限（风险分级 + 具体描述 tooltip） -->
						<span class="das-config-label">权限：</span>
						<a-tooltip
							v-for="p of dasPermissions(script.dasManifest)"
							:key="p.permission"
							:content="`${p.label}（${riskLabel(p.risk)}）：${p.description}`"
							position="top"
						>
							<a-tag
								size="small"
								:color="p.risk === 'high' ? 'red' : p.risk === 'medium' ? 'orange' : 'gray'"
							>
								{{ p.label }}
							</a-tag>
						</a-tooltip>
					</div>
					<div class="das-item-options mt-1">
						<a-space>
							<!-- 配置项（每项带类型/必填/默认值 tooltip） -->
							<span class="das-config-label">需配置：</span>
							<a-tooltip
								v-for="cfg of visibleConfigs(script.configs)"
								:key="cfg.label"
								:content="cfgTooltip(cfg)"
								position="top"
							>
								<a-tag size="small">
									{{ cfg.label }}
								</a-tag>
							</a-tooltip>
							<a-tooltip
								v-if="hiddenConfigCount(script.configs) > 0"
								:content="'还有：' + hiddenConfigLabels(script.configs)"
								position="top"
							>
								<a-tag
									size="small"
									color="arcoblue"
								>
									+{{ hiddenConfigCount(script.configs) }}
								</a-tag>
							</a-tooltip>
						</a-space>
					</div>
				</div>
				<!-- 内置程序：原单行布局 -->
				<div
					v-else
					class="d-flex align-items-center gap-2 justify-content-between"
				>
					<div class="d-flex align-items-center">
						<img
							v-if="script.icon && !failedIcons.has(script.icon)"
							:src="iconUrl(script.icon)"
							class="script-icon me-1"
							@error="script.icon && failedIcons.add(script.icon)"
						/>
						<GlobeIcon
							v-else
							:size="18"
							class="script-icon-fallback me-1"
						/>
						<b> {{ script.name }} </b>
					</div>
					<span
						style="font-size: 12px"
						class="text-secondary float-end"
					>
						<span> 需配置 : </span>
						<a-space>
							<a-tag
								v-for="cfg of visibleConfigs(script.configs)"
								:key="cfg.label"
								size="small"
							>
								{{ cfg.label }}
							</a-tag>
							<a-tooltip
								v-if="hiddenConfigCount(script.configs) > 0"
								:content="'还有：' + hiddenConfigLabels(script.configs)"
								position="top"
							>
								<a-tag
									size="small"
									color="arcoblue"
								>
									+{{ hiddenConfigCount(script.configs) }}
								</a-tag>
							</a-tooltip>
						</a-space>
					</span>
				</div>
			</template>
			<!-- 底部操作插槽透传：与 CommonSelector 确认按钮同一行 -->
			<template #actions><slot name="actions" /></template>
		</CommonSelector>
	</div>
</template>

<script setup lang="ts">
import { reactive, computed, onMounted, ref } from 'vue';
import { RawAutomationScript } from './index';
import { PermissionEngine, type DynamicAsManifest } from '@ocs-desktop/common/web';
import CommonSelector from '../CommonSelector.vue';
import { bridge } from '../../utils/bridge';
import { iconUrl } from '../../utils';
import { GlobeIcon } from 'lucide-vue-next';
import { Message } from '@arco-design/web-vue';
import { store } from '../../store';
import { Folder } from '../../fs/folder';
import { Browser } from '../../fs/browser';

const state = reactive({
	search: '',
	loading: true,
	error: ''
});

/** 加载失败的图标地址集合，命中后改用默认地球图标 */
const failedIcons = reactive(new Set<string>());

const props = withDefaults(
	defineProps<{
		automationScripts: RawAutomationScript[];
		multiple?: boolean;
	}>(),
	{
		automationScripts: () => [],
		multiple: true
	}
);

const emits = defineEmits<{
	(e: 'confirm', automationScripts: RawAutomationScript[]): void;
	/** 卸载第三方程序完成（父组件据此关闭选择弹窗，避免已卸载条目残留选中态） */
	(e: 'uninstalled', dasId: string): void;
}>();

const rawScripts = ref<RawAutomationScript[]>([]);
const scripts = computed<RawAutomationScript[]>(() => rawScripts.value.filter((s) => s.name.includes(state.search)));

/** 分组展示：内置程序与第三方程序（DAS）分类，不并列混排 */
const scriptGroups = computed(() => {
	const withKey = (s: RawAutomationScript) => ({ key: s.dasId ? 'das:' + s.dasId : s.name, ...s });
	const builtin = scripts.value.filter((s) => !s.dasId).map(withKey);
	const thirdParty = scripts.value.filter((s) => s.dasId).map(withKey);
	return [
		{ title: `内置程序（${builtin.length}）`, items: builtin },
		{ title: `第三方程序（${thirdParty.length}）`, items: thirdParty }
	];
});

onMounted(loadRawScripts);

/** 添加第三方程序成功后由父组件调用刷新 */
defineExpose({ loadRawScripts });

/** CommonSelector 实例（卸载后剔除选中态用；泛型组件不能用 InstanceType，显式声明暴露接口） */
const commonSelectorRef = ref<{ removeSelected: (key: string) => void }>();

/** 卸载第三方程序：主进程删包（含强杀运行中沙盒）→ 清理加密基准与全部浏览器配置 → 落盘 → 刷新 */
async function uninstallThirdParty(script: RawAutomationScript) {
	const dasId = script.dasId;
	if (!dasId) return;
	try {
		await bridge.methods.dynamicAsUninstall(dasId);
		// 清理完整性基准（主进程不直接写 render store，防整树保存覆盖，故由渲染层统一清理）
		delete store.render.dynamicAs[dasId];
		// 从全部浏览器实体的自动化程序中移除该条目（已卸载程序不应再随启动运行）
		const browsers = Folder.from(store.render.browser.root.uid).findAll((e) => e.type === 'browser') as Browser[];
		for (const browser of browsers) {
			browser.automationScripts = browser.automationScripts.filter((s) => s.dasId !== dasId);
		}
		// 主动落盘（与安装时同理，保证主进程状态一致）
		await bridge.methods.saveStore(
			JSON.stringify(store),
			store.render.setting.dev?.dataEncryption !== false && (await bridge.methods.isEncryptionAvailable())
		);
		Message.success(`已卸载「${script.name}」`);
		await loadRawScripts();
		// 保持弹窗打开：仅剔除已卸载条目的选中态，避免点「确定」时把已卸载程序带回来
		commonSelectorRef.value?.removeSelected('das:' + dasId);
		emits('uninstalled', dasId);
	} catch (e) {
		Message.error('卸载失败：' + (e instanceof Error ? e.message : String(e)));
	}
}

/** DAS 声明权限的展示标签（按风险降序） */
function dasPermissionLabels(manifest: DynamicAsManifest): string {
	const labels = PermissionEngine.describe(manifest.grant).map((p) => p.label);
	return labels.length ? labels.join('、') : '无';
}

/** DAS 声明权限展示数据（含风险分级与描述，供标签与 tooltip） */
function dasPermissions(manifest: DynamicAsManifest) {
	return PermissionEngine.describe(manifest.grant);
}

/** 风险级别中文描述 */
function riskLabel(risk: 'high' | 'medium' | 'low'): string {
	return risk === 'high' ? '高风险' : risk === 'medium' ? '中风险' : '低风险';
}

/** run-at 运行方式展示 */
function runAtLabel(runAt?: DynamicAsManifest['run-at']): string {
	return runAt === 'standalone' ? '独立运行' : runAt === 'idle' ? '空闲后运行' : '跟随浏览器运行';
}
function runAtDescription(runAt?: DynamicAsManifest['run-at']): string {
	return runAt === 'standalone'
		? '不随浏览器启动执行，仅点击卡片运行按钮手动触发（懒启动独立浏览器）'
		: runAt === 'idle'
		? '浏览器初始化完成后在后台执行，不阻塞启动流程'
		: '浏览器启动流程中与官方自动化程序并行执行';
}

/** 配置项 tooltip：类型/必填/占位说明/默认值 */
function cfgTooltip(cfg: any): string {
	const parts = [`类型：${cfg.type || 'text'}`, cfg.required ? '必填' : '选填'];
	if (cfg.placeholder) parts.push(String(cfg.placeholder));
	if (cfg.value !== undefined && cfg.value !== '') parts.push(`默认值：${String(cfg.value)}`);
	return parts.join('｜');
}

/** 在生命周期内加载数据，保持 setup 同步，避免无 Suspense 时组件不渲染 */
async function loadRawScripts() {
	state.loading = true;
	state.error = '';
	try {
		rawScripts.value = (await bridge.methods.getRawScripts()) ?? [];
	} catch (error) {
		state.error = error instanceof Error ? error.message : String(error);
	} finally {
		state.loading = false;
	}
}

/** 最多展示的配置项数量 */
const MAX_CONFIG_VISIBLE = 2;

/** 配置项是否可见：无依赖条件时按 hide 判断；有 visibleWhen 时按依赖配置项的值判断（此处用默认值评估） */
function isVisible(cfg: any, configs: any) {
	if (cfg.visibleWhen) {
		return configs[cfg.visibleWhen.key]?.value === cfg.visibleWhen.value;
	}
	return !cfg.hide;
}

/** 过滤掉 hide 或依赖条件不满足的配置项，最多展示 MAX_CONFIG_VISIBLE 个 */
function visibleConfigs(configs: any = {}): any[] {
	return Object.values(configs)
		.filter((cfg: any) => isVisible(cfg, configs))
		.slice(0, MAX_CONFIG_VISIBLE);
}

/** 超出最大展示数量而被省略的配置项数量 */
function hiddenConfigCount(configs: any = {}) {
	return Math.max(0, Object.values(configs).filter((cfg: any) => isVisible(cfg, configs)).length - MAX_CONFIG_VISIBLE);
}

/** 被省略的配置项标签，用于 tooltip 展示 */
function hiddenConfigLabels(configs: any = {}) {
	return Object.values(configs)
		.filter((cfg: any) => isVisible(cfg, configs))
		.slice(MAX_CONFIG_VISIBLE)
		.map((cfg: any) => cfg.label)
		.join('、');
}

function onConfirm(val: RawAutomationScript[]) {
	console.log(JSON.parse(JSON.stringify(val)));
	emits('confirm', JSON.parse(JSON.stringify(val)));
}
</script>

<style scoped lang="less">
.ps {
	border: 1px solid #e1e1e18c;
	padding: 6px;
	margin: 8px 0px;
	border-radius: 4px;
	cursor: pointer;

	&.selected {
		border: 1px solid #0d6efd8c;
	}
}

.script-icon {
	width: 18px;
	height: 18px;
	object-fit: contain;
	border-radius: 3px;
}

/* 第三方程序条目：第二行标签与配置信息（与名字左对齐缩进） */
.das-item-tags {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 4px;
	font-size: 12px;
}

.das-config-label {
	color: var(--theme-text-color-secondary);
	margin-left: 4px;
}

.das-item-options {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 4px;
	font-size: 12px;
}
</style>
