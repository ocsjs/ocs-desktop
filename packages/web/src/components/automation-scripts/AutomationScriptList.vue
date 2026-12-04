<template>
	<!-- 系统自动化：内置静态流程合并为单项展示（开发者模式/用户脚本权限/拓展验证/脚本安装更新/状态同步），
	     启动后自动运行，不可删除 -->
	<a-card class="as">
		<template #title>
			<div class="d-flex align-items-center gap-2">
				<CogIcon
					:size="18"
					class="script-icon-fallback"
				/>
				<span> 系统自动化 </span>
				<a-tag
					size="small"
					color="gray"
				>
					内置
				</a-tag>
			</div>
		</template>
		<template #extra>
			<a-tooltip content="内置系统自动化，仅作展示，不可删除">
				<LockIcon
					:size="14"
					class="text-secondary"
				/>
			</a-tooltip>
		</template>
		<div class="system-automation-desc">
			开发者模式开启、用户脚本权限、拓展加载验证、脚本安装/更新、脚本状态同步（删除/停用对齐）等系统级流程，浏览器启动后自动运行，不可删除。
		</div>
	</a-card>

	<template
		v-for="(script, index) of automationScripts"
		:key="index"
	>
		<a-card class="as">
			<template #title>
				<div class="d-flex align-items-center gap-2">
					<img
						v-if="script.icon && !failedIcons.has(script.icon)"
						:src="iconUrl(script.icon)"
						class="script-icon"
						@error="failedIcons.add(script.icon!)"
					/>
					<GlobeIcon
						v-else
						:size="18"
						class="script-icon-fallback"
					/>
					<span> {{ script.name }} </span>
					<a-tag
						v-if="script.dasManifest"
						size="small"
						color="orange"
					>
						第三方
					</a-tag>
				</div>
			</template>
			<template #extra>
				<a-space>
					<!-- run-at=standalone：独立运行（不随浏览器启动执行，仅手动触发） -->
					<a-tooltip
						v-if="script.dasManifest?.['run-at'] === 'standalone'"
						content="独立运行（懒启动独立浏览器执行，日志输出至 DevTools Console）"
					>
						<a-button
							size="mini"
							type="outline"
							:loading="runningDas.has(script.dasId!)"
							@click="runStandalone(script)"
						>
							<template #icon>
								<PlayIcon />
							</template>
						</a-button>
					</a-tooltip>
					<!-- 手动添加的自动化程序（内置/第三方）删除前统一二次确认 -->
					<a-popconfirm
						ok-text="删除"
						cancel-text="取消"
						@ok="remove(index)"
					>
						<template #content>
							确定删除自动化程序「{{ script.name }}」吗？ <br />删除后启动浏览器将不再运行该程序。
						</template>

						<a-button
							size="mini"
							type="outline"
							status="danger"
						>
							<template #icon>
								<XIcon />
							</template>
						</a-button>
					</a-popconfirm>
				</a-space>
			</template>
			<!-- DAS 第三方程序：基本信息与声明权限（配置项之前展示） -->
			<div
				v-if="script.dasManifest"
				class="das-meta"
			>
				<a-tag
					size="small"
					color="arcoblue"
					:title="runAtDescription(script.dasManifest['run-at'])"
				>
					{{ runAtLabel(script.dasManifest['run-at']) }}
				</a-tag>
				<span>v{{ script.dasManifest.version }}</span>
				<span v-if="script.dasManifest.author">作者：{{ script.dasManifest.author }}</span>
				<a-tag
					v-for="p of dasPermissions(script.dasManifest)"
					:key="p.permission"
					size="small"
					:color="p.risk === 'high' ? 'red' : p.risk === 'medium' ? 'orange' : 'gray'"
					:title="p.description"
				>
					{{ p.label }}
				</a-tag>
			</div>
			<div
				v-if="script.dasManifest?.description"
				class="das-desc"
			>
				{{ script.dasManifest.description }}
			</div>
			<div>
				<div
					v-for="(cfg, cfgKey) of script.configs"
					:key="cfgKey"
					class="as"
				>
					<div
						v-if="isVisible(script, cfg)"
						class="d-flex gap-2"
					>
						<div style="flex: 0 0 100px">
							<span> {{ cfg.label }} </span>
							<span
								v-if="cfg.required"
								class="text-danger"
							>
								*</span
							>
						</div>
						<div style="flex: auto">
							<a-input-password
								v-if="cfg.type === 'password'"
								v-model="cfg.value"
								size="small"
								:max-length="cfg.max"
								:error="!!getError(index, cfgKey)"
								:placeholder="cfg.placeholder || `输入 ${cfg.label} ...`"
								@blur="() => validate(index, cfgKey, cfg, true)"
								@input="() => validate(index, cfgKey, cfg)"
							/>
							<a-input-number
								v-else-if="cfg.type === 'number'"
								v-model="cfg.value"
								size="small"
								:min="cfg.min"
								:max="cfg.max"
								:error="!!getError(index, cfgKey)"
								:placeholder="cfg.placeholder || `输入 ${cfg.label} ...`"
								@change="() => validate(index, cfgKey, cfg, true)"
							/>
							<a-textarea
								v-else-if="cfg.type === 'textarea'"
								v-model="cfg.value"
								size="small"
								:max-length="cfg.max"
								:auto-size="{ minRows: 1, maxRows: 3 }"
								:error="!!getError(index, cfgKey)"
								:placeholder="cfg.placeholder || `输入 ${cfg.label} ...`"
								@blur="() => validate(index, cfgKey, cfg, true)"
								@input="() => validate(index, cfgKey, cfg)"
							/>
							<a-select
								v-else-if="cfg.type === 'select'"
								v-model="cfg.value"
								size="small"
								:options="cfg.options"
								:placeholder="cfg.placeholder || `选择 ${cfg.label} ...`"
							/>
							<a-switch
								v-else-if="cfg.type === 'switch'"
								v-model="cfg.value"
								size="small"
							/>
							<a-input
								v-else-if="cfg.type === 'url'"
								v-model="cfg.value"
								size="small"
								:max-length="cfg.max"
								:error="!!getError(index, cfgKey)"
								:placeholder="cfg.placeholder || `输入 ${cfg.label} ...`"
								@blur="() => onUrlBlur(index, cfgKey, cfg)"
								@press-enter="() => onUrlBlur(index, cfgKey, cfg)"
								@input="() => validate(index, cfgKey, cfg)"
							>
								<template #suffix>
									<LinkIcon
										v-if="cfg.value && normalizeUrl(cfg.value) !== String(cfg.value).trim()"
										:size="14"
										class="text-secondary"
										title="失焦后将自动补全 https:// 前缀"
									/>
								</template>
							</a-input>
							<a-input
								v-else
								v-model="cfg.value"
								size="small"
								:max-length="cfg.max"
								:error="!!getError(index, cfgKey)"
								:placeholder="cfg.placeholder || `输入 ${cfg.label} ...`"
								@blur="
									() => {
										cfg.value = cfg.value.trim();
										validate(index, cfgKey, cfg, true);
									}
								"
								@input="() => validate(index, cfgKey, cfg)"
							/>
							<!-- 格式错误警告 -->
							<div
								v-if="getError(index, cfgKey)"
								class="config-error"
							>
								<CircleAlertIcon style="font-size: 14px" />
								{{ getError(index, cfgKey) }}
							</div>
						</div>
					</div>
				</div>
			</div>
		</a-card>
	</template>
</template>

<script setup lang="ts">
import { reactive, onUnmounted } from 'vue';
import { RawAutomationScript } from './index';
import type { Config, DynamicAsManifest } from '@ocs-desktop/common/web';
import { normalizeUrl, validateConfigValue, PermissionEngine } from '@ocs-desktop/common/web';
import { iconUrl } from '../../utils';
import { GlobeIcon, XIcon, LinkIcon, CircleAlertIcon, CogIcon, LockIcon, PlayIcon } from 'lucide-vue-next';
import { bridge } from '../../utils/bridge';
import { onRendererEvent } from '../../utils/ipc';
import { Message } from '@arco-design/web-vue';

const props = defineProps<{
	automationScripts: RawAutomationScript[];
	/** 卡片所属浏览器 uid（独立运行日志同步进该浏览器 XTerm 用） */
	browserUid?: string;
}>();

const emits = defineEmits<{
	(e: 'update:automationScripts', automationScripts: RawAutomationScript[]): void;
}>();

/** 加载失败的图标地址集合，命中后改用默认地球图标 */
const failedIcons = reactive(new Set<string>());

/** DAS 声明权限展示数据（按风险降序：高危排前） */
function dasPermissions(manifest: DynamicAsManifest) {
	return PermissionEngine.describe(manifest.grant);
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

/** 独立运行中的 DAS（dasId 集合，防重复触发） */
const runningDas = reactive(new Set<string>());

/** 独立运行（run-at=standalone）：当前卡片配置值 → 主进程沙盒执行（懒启动独立浏览器） */
async function runStandalone(script: RawAutomationScript) {
	const dasId = script.dasId;
	if (!dasId || runningDas.has(dasId)) return;
	runningDas.add(dasId);
	Message.info(
		`开始独立运行「${script.name}」，日志同步输出到浏览器日志区（浏览器已启动时）与 DevTools Console（F12）`
	);
	try {
		const configs = Object.fromEntries(
			Object.entries(script.configs || {}).map(([key, cfg]) => [key, (cfg as Config).value])
		);
		const result = await bridge.methods.dynamicAsRunStandalone(dasId, configs, props.browserUid);
		if (result.ok) {
			Message.success(`「${script.name}」运行完成 ✓`);
		} else {
			Message.error(`「${script.name}」运行失败：${result.error || '未知错误'}`);
		}
	} catch (e) {
		Message.error('独立运行失败：' + (e instanceof Error ? e.message : String(e)));
	} finally {
		runningDas.delete(dasId);
	}
}

// 独立运行日志 → DevTools Console（F12 查看，调试输出）
const offDasLog = onRendererEvent('das-standalone-log', (dasId, level, text) => {
	console[level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'log'](`[das:${dasId}]`, text);
});
onUnmounted(() => offDasLog());

/** 格式错误提示：key = `${脚本索引}-${配置项key}` */
const errors = reactive<Record<string, string | undefined>>({});
/** 已失焦触碰过的输入项：触碰后开始输入实时校验，避免未输入就标红 */
const touched = reactive(new Set<string>());

function errKey(index: number, cfgKey: string) {
	return index + '-' + cfgKey;
}

/** 获取配置项当前格式错误提示 */
function getError(index: number, cfgKey: string) {
	return errors[errKey(index, cfgKey)];
}

/**
 * 输入自动检测：markTouched=true（失焦/变更）时标记已触碰并校验，
 * 之后每次输入实时重新校验，修正后警告自动消失
 */
function validate(index: number, cfgKey: string, cfg: Config, markTouched = false) {
	const key = errKey(index, cfgKey);
	if (markTouched) touched.add(key);
	if (!touched.has(key)) return;
	errors[key] = validateConfigValue(cfg);
}

/** 配置项是否可见：无依赖条件时按 hide 判断；有 visibleWhen 时按依赖配置项的当前值判断 */
function isVisible(script: RawAutomationScript, cfg: Config) {
	if (cfg.visibleWhen) {
		return script.configs[cfg.visibleWhen.key]?.value === cfg.visibleWhen.value;
	}
	return !cfg.hide;
}

/** url 类型配置失焦/回车：自动识别链接并补全 https:// 前缀，随后校验格式 */
function onUrlBlur(index: number, cfgKey: string, cfg: Config) {
	cfg.value = normalizeUrl(cfg.value);
	validate(index, cfgKey, cfg, true);
}

function remove(index: number) {
	const arr = [...props.automationScripts];
	arr.splice(index, 1);
	emits('update:automationScripts', arr);

	// 同步错误状态索引：删除脚本后，其后脚本整体前移一位
	const newErrors: Record<string, string | undefined> = {};
	const newTouched = new Set<string>();
	for (const key of Object.keys(errors)) {
		const sep = key.indexOf('-');
		const idx = Number(key.slice(0, sep));
		const cfgKey = key.slice(sep + 1);
		if (idx === index) continue;
		const target = idx > index ? idx - 1 : idx;
		newErrors[target + '-' + cfgKey] = errors[key];
		if (touched.has(key)) newTouched.add(target + '-' + cfgKey);
	}
	Object.keys(errors).forEach((k) => delete errors[k]);
	Object.assign(errors, newErrors);
	touched.clear();
	newTouched.forEach((k) => touched.add(k));
}
</script>

<style scoped lang="less">
.as + .as {
	margin-top: 8px;
}

.system-automation-desc {
	font-size: 12px;
	color: var(--theme-text-color-secondary);
	line-height: 1.6;
}

/* DAS 第三方程序：基本信息与权限行 */
.das-meta {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 6px;
	font-size: 12px;
	color: var(--theme-text-color-secondary);
	margin-bottom: 6px;
}

.das-desc {
	font-size: 12px;
	color: var(--theme-text-color-secondary);
	line-height: 1.6;
	margin-bottom: 6px;
}

.script-icon {
	width: 18px;
	height: 18px;
	object-fit: contain;
	border-radius: 3px;
}

/* 格式错误警告文字（黄色警示，不与必填星号的红色冲突） */
.config-error {
	display: flex;
	align-items: center;
	gap: 4px;
	margin-top: 2px;
	font-size: 12px;
	color: #e6a23c;
	line-height: 1.4;

	body[arco-theme='dark'] & {
		/* 暗色下提高亮度保证可读 */
		color: #fdd663;
	}
}
</style>
