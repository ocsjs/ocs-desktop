/**
 * 初始化窗口页面逻辑（原生 JS + JSDoc 类型，目录级 jsconfig.json 开启 checkJs）。
 * 状态经 preload 暴露的 window.ocsInit 与主进程通信（ocs-init:* 通道），无任何网络能力。
 */
(function () {
	'use strict';

	var ocsInit = window.ocsInit;

	/** @type {Record<import('@ocs-desktop/common').InitStatus, string>} */
	var TITLE_MAP = {
		idle: 'OCS桌面版 - 初始化',
		loading: 'OCS桌面版 - 初始化',
		done: '初始化完成',
		restart: '初始化完成',
		error: '初始化失败'
	};

	/** @type {Record<import('@ocs-desktop/common').InitStatus, string>} */
	var FOOTER_MAP = {
		idle: '关闭',
		loading: '关闭',
		done: '完成',
		restart: '重启中…',
		error: '关闭'
	};

	/** 日志为空时的占位条目 @type {import('@ocs-desktop/common').InitLogEntry} */
	var PLACEHOLDER_LOG = { text: '正在准备初始化环境...', state: 'active', index: 0 };

	var titleEl = /** @type {HTMLElement} */ (document.getElementById('title'));
	var listEl = /** @type {HTMLElement} */ (document.getElementById('log-list'));
	var footerEl = /** @type {HTMLElement} */ (document.getElementById('footer'));
	var footerBtn = /** @type {HTMLButtonElement} */ (document.getElementById('footer-btn'));
	var switchBtn = /** @type {HTMLButtonElement} */ (document.getElementById('switch-btn'));
	var quitBtn = /** @type {HTMLButtonElement} */ (document.getElementById('quit-btn'));
	var confirmOverlay = /** @type {HTMLElement} */ (document.getElementById('confirm-overlay'));

	/** 当前初始化状态（render 时更新），用于决定关闭行为 */
	var currentStatus = /** @type {import('@ocs-desktop/common').InitStatus} */ ('idle');

	/**
	 * 关闭按钮：初始化进行中（loading/idle）先弹页内确认框；
	 * 出错/完成/重启中直接关闭窗口（出错时主进程等待窗口关闭后放行启动流程）。
	 */
	function requestClose() {
		if (!ocsInit) return;
		if (currentStatus === 'loading' || currentStatus === 'idle') {
			confirmOverlay.style.display = 'flex';
			return;
		}
		ocsInit.close();
	}
	document.getElementById('close-btn')?.addEventListener('click', requestClose);
	footerBtn.addEventListener('click', requestClose);
	switchBtn.addEventListener('click', function () {
		if (ocsInit) ocsInit.switchSource();
	});
	// 底部「退出软件」按钮（仅出错时显示）：初始化已中止，直接强制退出
	quitBtn.addEventListener('click', function () {
		if (ocsInit) ocsInit.forceQuit();
	});

	// 确认弹窗：继续等待 → 收起；立即关闭 → 停止初始化并退出软件（不重启）
	document.getElementById('confirm-cancel')?.addEventListener('click', function () {
		confirmOverlay.style.display = 'none';
	});
	document.getElementById('confirm-ok')?.addEventListener('click', function () {
		if (ocsInit) ocsInit.forceQuit();
	});

	/**
	 * 状态图标：加载中 spinner / 失败 error / 完成 check（SVG 静态字符串，无注入风险）
	 * @param {import('@ocs-desktop/common').InitLogState} state
	 */
	function iconHtml(state) {
		if (state === 'active') {
			return '<span class="spinner"></span>';
		}
		if (state === 'error') {
			return (
				'<svg class="log-error" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
				'<circle cx="12" cy="12" r="9"/>' +
				'<path d="M12 7v6M12 16h.01" stroke-linecap="round"/>' +
				'</svg>'
			);
		}
		return (
			'<svg class="log-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" ' +
			'stroke-linecap="round" stroke-linejoin="round">' +
			'<path d="M20 6L9 17l-5-5"/>' +
			'</svg>'
		);
	}

	/** @param {import('@ocs-desktop/common').InitStatusState} data */
	function render(data) {
		var status = data.status || 'idle';
		currentStatus = status;
		var logs = data.logs && data.logs.length ? data.logs : [PLACEHOLDER_LOG];

		titleEl.textContent = TITLE_MAP[status] || TITLE_MAP.idle;
		footerBtn.textContent = FOOTER_MAP[status] || '关闭';
		// 关闭按钮固定为 type=text 灰色（次级操作；出错时的强调按钮为「退出软件」）
		footerBtn.className = 'dialog-btn dialog-btn-text';
		// 底部操作区：仅出错或「切换高速下载」可用时显示（正常初始化期间隐藏）
		switchBtn.hidden = !data.canSwitchToCdn;
		quitBtn.hidden = status !== 'error';
		footerEl.hidden = status !== 'error' && !data.canSwitchToCdn;

		// 结构用模板拼接（内容静态安全），日志文本经 textContent 赋值防注入
		listEl.innerHTML = logs
			.map(function (e) {
				return (
					'<li class="log-item ' +
					e.state +
					'"><span class="log-icon">' +
					iconHtml(e.state) +
					'</span><span class="log-text"></span></li>'
				);
			})
			.join('');
		var textEls = listEl.querySelectorAll('.log-text');
		logs.forEach(function (e, i) {
			textEls[i].textContent = e.text;
		});
		// 滚动到最新一条
		listEl.scrollTop = listEl.scrollHeight;
	}

	if (ocsInit) {
		// 先拉取一次当前状态（覆盖订阅前已产生的进度），再订阅主进程推送
		ocsInit.getStatus().then(function (data) {
			if (data && typeof data === 'object') render(data);
		});
		ocsInit.onStatus(function (data) {
			if (data && typeof data === 'object') render(data);
		});
	}
})();
