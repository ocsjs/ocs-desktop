/**
 * electron-builder afterPack 钩子（仅 macOS）：打包产物签名兜底校验。
 *
 * 背景：electronFuses 会改写 Electron Framework 内部的 fuse 位，任何改写都会让 Electron 出厂自带的
 * ad-hoc（linker）签名失效。macOS 26+ 对 Mach-O 页哈希校验更严格，签名失效的应用会在启动瞬间被内核
 * 杀掉，崩溃报告为：
 *
 *   Exception Type:  EXC_BAD_ACCESS (SIGKILL (Code Signature Invalid))
 *   Termination Reason: Namespace CODESIGNING, Code 2, Invalid Page
 *   0   Electron Framework   electron::fuses::IsRunAsNodeEnabled() + 4
 *
 * 用户侧现象是「双击无反应 / 图标闪一下就没了」，且因为进程不是崩溃退出，普通日志里什么都看不到。
 *
 * electron.builder.json 中的 electronFuses.resetAdHocDarwinSignature 已负责在改写 fuse 后补齐 ad-hoc
 * 签名，但它依赖 @electron/fuses 与 electron-builder 的实现细节，工具链升级或签名环境漂移时可能静默失效。
 * 因此在打包结束时做一次硬校验：
 *   1. 校验 _CodeSignature/CodeResources 是否存在（ad-hoc 签名也必须带这一项，否则 macOS 26+ 判无效）；
 *   2. codesign --verify --deep --strict 全量校验；
 *   3. 仅当产物未使用 Developer ID 签名且校验失败时，做一次整体 ad-hoc 重签后再校验；
 *   4. 仍然失败则抛错让构建失败，避免把「装得上、打不开」的包发到更新源。
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

function run(cmd, args) {
	return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function verify(appPath) {
	try {
		run('codesign', ['--verify', '--deep', '--strict', '--verbose=2', appPath]);
		return '';
	} catch (e) {
		return `${e.stdout ?? ''}${e.stderr ?? ''}`.trim() || String(e.message ?? e);
	}
}

function signingIdentity(appPath) {
	try {
		const out = run('codesign', ['-dv', '--verbose=2', appPath]);
		const team = /TeamIdentifier=(.+)/.exec(out)?.[1]?.trim();
		const signature = /Signature=(.+)/.exec(out)?.[1]?.trim();
		return { team, signature };
	} catch (e) {
		return { team: undefined, signature: undefined };
	}
}

module.exports = async function afterPackSignatureCheck(context) {
	if (context.electronPlatformName !== 'darwin') {
		return;
	}

	const appPath = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
	const codeResources = path.join(appPath, 'Contents', '_CodeSignature', 'CodeResources');
	const { team, signature } = signingIdentity(appPath);
	const isDeveloperId = Boolean(team) && signature !== 'adhoc';

	// Developer ID 产物由后续签名/公証流程负责，这里只做校验，不做重签
	if (isDeveloperId) {
		const failure = verify(appPath);
		if (failure) {
			throw new Error(`[afterPack] Developer ID 签名校验失败（TeamIdentifier=${team}）：\n${failure}`);
		}
		return;
	}

	const missingResources = !fs.existsSync(codeResources);
	const failure = missingResources ? '缺少 Contents/_CodeSignature/CodeResources' : verify(appPath);
	if (!failure) {
		return;
	}

	console.warn(`[afterPack] macOS 产物签名不可用（${failure.split('\n')[0]}），执行 ad-hoc 重签`);
	run('codesign', ['--force', '--deep', '--sign', '-', appPath]);

	const after = verify(appPath);
	if (after) {
		throw new Error(
			'[afterPack] ad-hoc 重签后仍无法通过校验，产物在 macOS 26+ 启动时会被 SIGKILL：\n' +
				`${after}\n` +
				'请检查 electronFuses.resetAdHocDarwinSignature 与 electron-builder 版本。'
		);
	}
	console.warn('[afterPack] ad-hoc 重签完成，签名校验通过');
};
