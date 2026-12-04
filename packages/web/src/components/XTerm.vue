<template>
	<div
		ref="xtermRef"
		class="xterm-container"
		title="鼠标拖拽选中日志，Ctrl+C 复制"
	/>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue';
import 'xterm/css/xterm.css';

import { XTerm } from '../utils/xterm';
import { Process } from '../utils/process';
import { onRendererEvent } from '../utils/ipc';
import { Browser } from '../fs/browser';

const props = defineProps<{
	uid: string;
}>();

const xterm = new XTerm();
const xtermRef = ref();

/**
 * 容器尺寸监听：组件挂载时可能位于收起的折叠面板内（容器不可见、尺寸为 0，fit 失败导致终端尺寸异常、无法滚动），
 * 折叠展开/抽屉动画结束后容器获得真实尺寸，此时重新 fit 恢复正常渲染与滚动
 */
let resizeObserver: ResizeObserver | undefined;

onMounted(() => {
	openXTerm();
	resizeObserver = new ResizeObserver(() => xterm.fit());
	resizeObserver.observe(xtermRef.value);
});

/**
 * 独立运行（standalone）日志兜底：浏览器未启动时无 Process 可接收 script-worker 转发，
 * 直接订阅 das-standalone-log（仅本浏览器配置的 DAS）写入日志区；
 * 浏览器运行中该日志已由 script-worker 通道进入，跳过避免重复显示。
 */
const offDasLog = onRendererEvent('das-standalone-log', (dasId, level, text) => {
	if (Process.isRunning(props.uid)) return;
	const configured = Browser.from(props.uid)?.automationScripts?.some((s) => s.dasId === dasId);
	if (!configured) return;
	xterm.write(`${level === 'error' ? '[错误] : ' : ''}${text}\n`);
});

onUnmounted(() => {
	resizeObserver?.disconnect();
	offDasLog();
	// 移除 console 事件监听，防止组件反复挂载导致监听累积。
	// 必须使用挂载时绑定的同一实例：浏览器关闭后 Process 已从 processes 移除，
	// 重新 Process.from 查找会拿不到导致 off 静默失效
	boundProcess?.off('console', onConsole);
	boundProcess?.off('console-stderr', onConsoleStderr);
	boundProcess = undefined;
});

const onConsole = (data: string) => xterm.write(data);
const onConsoleStderr = (data: string) => xterm.write(`[错误] : ${data}`);

/** 挂载时绑定的 Process 实例（卸载解绑用） */
let boundProcess: Process | undefined;

/**
 * 绑定/换绑 Process 实例。
 * 修复场景：浏览器未运行时先打开日志卡片（无实例可绑定），随后启动浏览器/重启浏览器——
 * 旧实现只在挂载时绑定一次，之后永不换绑导致整段日志丢失；
 * 现通过 watch(Process.from) 在实例出现/替换时自动接管（含历史日志补显）。
 */
function bindProcess(p?: Process) {
	if (boundProcess === p) return;
	// 解绑旧实例（防重复订阅与泄漏；旧实例被 Process.remove 后 off 仍安全）
	boundProcess?.off('console', onConsole);
	boundProcess?.off('console-stderr', onConsoleStderr);
	boundProcess = p;
	if (!p) return;
	// 历史日志补显（换绑/重启后保持输出连续性）
	for (const log of p.logs || []) {
		xterm.write(log);
	}
	// worker stdio 由主进程转发（'script-worker' 频道 → Process console/console-stderr 事件）
	p.on('console', onConsole);
	p.on('console-stderr', onConsoleStderr);
}

// 进程实例响应式换绑：未运行 → 启动（undefined → 实例）、重启（旧实例 → 新实例）
watch(
	() => Process.from(props.uid),
	(p) => bindProcess(p)
);

function openXTerm() {
	/** 绑定元素 */
	xterm.open(xtermRef.value as HTMLElement);
	xterm.clear();
	bindProcess(Process.from(props.uid));
	xterm.fit();
}
</script>

<style scoped lang="less">
.xterm-container {
	/* fix : https://github.com/xtermjs/xterm.js/issues/3564#issue-1062239799 */
	overflow: hidden;
	height: 200px;
	border-radius: 4px;
	padding: 12px;
	background-color: #32302f;
	/* 阻断滚动链：滚轮落在容器 padding 区域时也不带动外层滚动 */
	overscroll-behavior: contain;

	/* xterm.css 默认为 overflow-y: scroll，无日志时滚动条也常驻；改为 auto 按需显示 */
	:deep(.xterm-viewport) {
		overflow-y: auto !important;
		/* 阻断滚动链：日志区内滚轮到顶/到底后不带动外层抽屉内容滚动 */
		overscroll-behavior: contain;
	}
}
</style>
