const path = require('path');
const fs = require('fs');
const { series, src, dest } = require('gulp');
const zip = require('gulp-zip');

// esbuild 未声明在根 package.json，从 packages/app 的依赖（electron-vite → esbuild）解析
const esbuild = require(require.resolve('esbuild', {
	paths: [path.join(__dirname, '../packages/app')]
}));

// 打包“强制升级引导包” upgrader.zip：
// 旧版客户端（zip 热更新机制）通过 ocs-app-infos.json 中新版本条目的 url 下载此 zip，
// 经旧逻辑替换 resources/app 并重启后变成升级引导器，引导用户安装最新安装包。
//
// 构建：esbuild 将 upgrader-stub/main.ts 连同 NetUtils（分块下载/重试/代理降级）与
// axios 等纯 JS 依赖内联打包为单文件 main.js（electron 外置，运行时零外部依赖），
// 产物：upgrader-stub/dist/upgrader.zip（zip 根目录即 resources/app 内容：package.json + main.js）

const STUB_DIR = path.join(__dirname, '../upgrader-stub');
const STAGING_DIR = path.join(STUB_DIR, 'dist/app');

async function bundleStub() {
	// 清理 staging，避免上一版产物残留混入 zip
	fs.rmSync(STAGING_DIR, { recursive: true, force: true });
	fs.mkdirSync(STAGING_DIR, { recursive: true });
	const alias = {
		// common 别名到源码（与 electron.vite.config.ts 同策略，避免依赖 lib 产物新旧）
		'@ocs-desktop/common': path.join(__dirname, '../packages/common/index.ts')
	};
	// 主进程入口（NetUtils 分块下载/重试/代理降级内联）
	await esbuild.build({
		entryPoints: [path.join(STUB_DIR, 'main.ts')],
		bundle: true,
		platform: 'node',
		format: 'cjs',
		// 兼容 2.x 时代旧 Electron（Node 14+）
		target: 'node14',
		// electron 由旧客户端运行时提供，外置；lazy require('electron') 同样保持外置
		external: ['electron'],
		alias,
		outfile: path.join(STAGING_DIR, 'main.js'),
		minify: true,
		logLevel: 'warning'
	});
	// 页面 preload（window.ocsUpgrader 窄接口，同一源码应用内经 electron-vite 构建）
	await esbuild.build({
		entryPoints: [path.join(__dirname, '../packages/app/src/preload/upgrader.ts')],
		bundle: true,
		platform: 'node',
		format: 'cjs',
		target: 'node14',
		external: ['electron'],
		alias,
		outfile: path.join(STAGING_DIR, 'preload.js'),
		minify: true,
		logLevel: 'warning'
	});
	// zip 根目录结构 = resources/app 内容：package.json + main.js + preload.js + page.html
	fs.copyFileSync(path.join(STUB_DIR, 'package.json'), path.join(STAGING_DIR, 'package.json'));
}

/**
 * 分发升级引导页静态三件套（app/public/windows/，零构建）：
 * 整目录拷贝 shared.css + upgrader/ 到 dist/app/windows/，不再依赖 electron-vite 构建产物。
 */
function copyWindowsPages() {
	const srcDir = path.join(__dirname, '../packages/app/windows');
	const destDir = path.join(STAGING_DIR, 'windows');
	fs.rmSync(destDir, { recursive: true, force: true });
	fs.mkdirSync(destDir, { recursive: true });
	fs.copyFileSync(path.join(srcDir, 'shared.css'), path.join(destDir, 'shared.css'));
	fs.cpSync(path.join(srcDir, 'upgrader'), path.join(destDir, 'upgrader'), { recursive: true });
	return Promise.resolve();
}

function packUpgraderStub() {
	return src(['../upgrader-stub/dist/app/**/*'], { base: '../upgrader-stub/dist/app' })
		.pipe(zip('upgrader.zip'))
		.pipe(dest('../upgrader-stub/dist'));
}

exports.default = series(bundleStub, copyWindowsPages, packUpgraderStub);
