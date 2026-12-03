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
			:selected="props.automationScripts.map((s) => ({ key: s.dasId ? 'das:' + s.dasId : s.name, ...s }))"
			:multiple="props.multiple"
			:list="scripts.map((s) => ({ key: s.dasId ? 'das:' + s.dasId : s.name, ...s }))"
			@select="onConfirm"
		>
			<template #content="{ item: script }">
				<div class="d-flex align-items-center gap-2 justify-content-between">
					<div class="d-flex align-items-center">
						<!-- 
						这里存在三种情况，第一种有图片正常显示
						第二种图标字段空着，显示 Icon 地球图标
						第三种后台解析失败、或者为空：显示空白 SVG
						 -->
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
						<!-- 第三方动态自动化脚本（DAS）：标识 + 基本信息/声明权限 tooltip -->
						<a-tooltip
							v-if="script.dasManifest"
							position="top"
						>
							<template #content>
								<div>动态自动化脚本（DAS） · v{{ script.dasManifest.version }}</div>
								<div v-if="script.dasManifest.author">作者：{{ script.dasManifest.author }}</div>
								<div v-if="script.dasManifest.description">{{ script.dasManifest.description }}</div>
								<div>声明权限：{{ dasPermissionLabels(script.dasManifest) }}</div>
							</template>
							<a-tag
								size="small"
								color="orange"
								class="ms-1"
							>
								第三方
							</a-tag>
						</a-tooltip>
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
}>();

const rawScripts = ref<RawAutomationScript[]>([]);
const scripts = computed<RawAutomationScript[]>(() => rawScripts.value.filter((s) => s.name.includes(state.search)));

onMounted(loadRawScripts);

/** 添加第三方程序成功后由父组件调用刷新 */
defineExpose({ loadRawScripts });

/** DAS 声明权限的展示标签（按风险降序） */
function dasPermissionLabels(manifest: DynamicAsManifest): string {
	const labels = PermissionEngine.describe(manifest.grant).map((p) => p.label);
	return labels.length ? labels.join('、') : '无';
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
</style>
