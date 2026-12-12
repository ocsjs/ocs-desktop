/**
 * linux-arm64 内置浏览器（Debian Chromium）zip 制作脚本。
 *
 * 背景：Google 不为 linux-arm64 发布 Chrome for Testing，但 OCS 的脚本管理器拓展
 * 依赖 --load-extension（Google Chrome 137+ 已移除）。Debian 开源 Chromium 构建
 * 保留了该能力，故用作 linux-arm64 的内置浏览器。
 *
 * 本脚本自动化整个制作流程：
 *   1. 从 Debian 官方源下载 chromium + chromium-common + 依赖库（libminizip/libXNVCtrl）的 arm64 deb
 *   2. 解包合并，二进制改名 chrome，按 CfT 布局组织为 chrome-linux-arm64/
 *   3. patchelf 设置 RUNPATH=$ORIGIN（使二进制从自身目录加载 .so，无需 LD_LIBRARY_PATH）
 *   4. 打包为 zip（保留执行位），输出 sha256 —— 需手动同步到 chrome.source.ts 的
 *      BUILTIN_CHROME_SHA256['linux-arm64'] 与下载源托管地址
 *
 * 用法：
 *   node scripts/make-linux-arm64-chromium.js [chromium版本]
 *   默认版本 156.0.8078.114-1~deb13u1（Debian 13 trixie security，glibc 2.41 兼容）
 *
 * 依赖：patchelf、python3（或系统 zip）、curl、dpkg-deb（均为 Debian/Ubuntu 常规工具）
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const VERSION = process.argv[2] || '156.0.8078.114-1~deb13u1';
const WORK = path.join('/tmp', 'ocs-arm64-chromium-build');
const OUT_ZIP = path.join(WORK, 'chrome-linux-arm64.zip');

// Debian 主源保留历史版本。security 池只留最新版，锁定的 114 已从那里下架。
const SEC = 'https://deb.debian.org/debian/pool/main/c/chromium';
const ZLIB = 'https://deb.debian.org/debian/pool/main/z/zlib';
const NVSETTINGS = 'https://deb.debian.org/debian/pool/main/n/nvidia-settings';

function run(cmd, opts = {}) {
	console.log('  $', cmd.length > 110 ? cmd.slice(0, 110) + '…' : cmd);
	return execSync(cmd, { stdio: 'inherit', shell: '/bin/bash', ...opts });
}

function download(url, dest) {
	run(`curl -fsSL --retry 3 -C - -o ${dest} "${url}"`);
}

function main() {
	console.log(`[arm64-chromium] 版本 ${VERSION}`);
	fs.rmSync(WORK, { recursive: true, force: true });
	fs.mkdirSync(WORK, { recursive: true });
	process.chdir(WORK);

	console.log('\n[1/5] 下载 deb 包');
	download(`${SEC}/chromium_${VERSION}_arm64.deb`, 'chromium.deb');
	download(`${SEC}/chromium-common_${VERSION}_arm64.deb`, 'chromium-common.deb');
	// 依赖库：版本号随发行版滚动，这里用 trixie 当前值；失效时到对应 pool 目录查最新文件名
	download(`${ZLIB}/libminizip1t64_1.3.dfsg+really1.3.1-1+deb13u1_arm64.deb`, 'minizip.deb');
	download(`${NVSETTINGS}/libxnvctrl0_470.239.06-1_arm64.deb`, 'xnvctrl.deb');

	console.log('\n[2/5] 解包合并');
	run('mkdir -p x-c x-common x-mz x-nv');
	run('dpkg-deb -x chromium.deb x-c');
	run('dpkg-deb -x chromium-common.deb x-common');
	run('dpkg-deb -x minizip.deb x-mz');
	run('dpkg-deb -x xnvctrl.deb x-nv');

	const out = path.join(WORK, 'repack', 'chrome-linux-arm64');
	fs.mkdirSync(out, { recursive: true });
	run(`cp -r x-c/usr/lib/chromium/* ${out}/`);
	run(`cp -r x-common/usr/lib/chromium/* ${out}/`);
	// 依赖库（chromium 硬链接 libXNVCtrl/libminizip，缺则无法启动）
	run(`cp x-mz/usr/lib/aarch64-linux-gnu/libminizip.so.1* ${out}/ 2>/dev/null || true`);
	run(`cp x-nv/usr/lib/aarch64-linux-gnu/libXNVCtrl.so.0* ${out}/ 2>/dev/null || true`);

	console.log('\n[3/5] 精简与改名');
	// 调试用 validation layer / mock icd / TOC 索引运行不需要
	run(`rm -f ${out}/libVkLayer_khronos_validation.so* ${out}/libVkICD_mock_icd.so* ${out}/*.TOC 2>/dev/null || true`);
	// CfT 布局：二进制名 chrome
	run(`mv ${out}/chromium ${out}/chrome`);

	console.log('\n[4/5] 设置 RUNPATH=$ORIGIN（免 LD_LIBRARY_PATH）');
	// 单引号传给 bash，避免 \$ORIGIN 被写成字面量。模板字符串里 $ORIGIN 不会被插值。
	run(`patchelf --set-rpath '$ORIGIN' ${out}/chrome`);
	run(`chmod +x ${out}/chrome ${out}/chrome_crashpad_handler 2>/dev/null || true`);

	console.log('\n[5/5] 打包 zip（保留执行位）');
	process.chdir(path.join(WORK, 'repack'));
	// python3 zipfile 可保留 unix 执行位；系统 zip 亦可
	run(
		`python3 - <<'PYEOF'
import zipfile, os, time
out = "${OUT_ZIP}"
if os.path.exists(out): os.remove(out)
with zipfile.ZipFile(out, 'w') as z:
    for dirpath, dirs, files in os.walk('chrome-linux-arm64'):
        for f in files:
            fp = os.path.join(dirpath, f)
            st = os.stat(fp)
            zi = zipfile.ZipInfo(fp, time.localtime(st.st_mtime)[:6])
            zi.compress_type = zipfile.ZIP_DEFLATED
            zi.external_attr = (st.st_mode & 0o777) << 16
            with open(fp, 'rb') as fd:
                z.writestr(zi, fd.read(), compresslevel=6)
print('zip written')
PYEOF`
	);

	const buf = fs.readFileSync(OUT_ZIP);
	const sha = crypto.createHash('sha256').update(buf).digest('hex');
	console.log('\n===========================================');
	console.log('产物:', OUT_ZIP);
	console.log('大小:', (buf.length / 1048576).toFixed(1), 'MB');
	console.log('sha256:', sha);
	console.log('\n后续步骤：');
	console.log('1. 上传 zip 到托管源，把直链写入 chrome.source.ts 的 LINUX_ARM64_CHROME_URL');
	console.log(`2. 把 sha256 同步到 BUILTIN_CHROME_SHA256['linux-arm64']（当前值需与此处一致）`);
	console.log('===========================================');
}

main();
