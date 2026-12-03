/**
 * 构建后签名模式（WIN_SIGN_MODE=post-build）的更新元数据重建。
 *
 * latest.yml / *.blockmap 在 electron-builder 构建时按「未签名文件」生成；
 * 构建后经 SignPath 签名，exe 内容变化、SHA512 随之改变，若不同步重建，
 * electron-updater 客户端会因哈希校验失败而拒绝更新。本脚本：
 *
 * 1. 对 releases/ 下 latest*.yml 中引用的每个文件重算 sha512（base64）与 size；
 * 2. 同步重建顶层 path/sha512（electron-updater 读取的主入口）；
 * 3. 对存在对应 .blockmap 的产物，用 electron-builder 内部同款
 *    buildBlockMap(file, "gzip", outFile) 重新生成（差量更新依赖此文件）。
 *
 * 依赖解析：脚本自身零新增依赖，通过 createRequire 从 electron-builder →
 * app-builder-lib 的依赖树中复用 js-yaml 与 blockmap 工具（pnpm 严格隔离下
 * 不能直接 require 非直接依赖，必须从依赖方逐层解析）。
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createRequire } = require('module');

const appDir = path.resolve(__dirname, '..');
const builderRequire = createRequire(require.resolve('electron-builder/package.json', { paths: [appDir] }));
const alibRequire = createRequire(builderRequire.resolve('app-builder-lib/package.json'));
const yaml = alibRequire('js-yaml');
const { buildBlockMap } = alibRequire('./out/targets/blockmap/blockmap');

// 默认仓库根 releases/（electron.builder.json directories.output），可传参覆盖（用于测试）
const releasesDir = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(appDir, '../../releases');

function sha512Base64(file) {
	return crypto.createHash('sha512').update(fs.readFileSync(file)).digest('base64');
}

async function main() {
	const metaFiles = fs.readdirSync(releasesDir).filter((f) => /^latest.*\.yml$/.test(f));
	if (metaFiles.length === 0) {
		throw new Error(`未找到 latest*.yml（目录：${releasesDir}），请先完成 electron-builder 构建`);
	}

	for (const metaFile of metaFiles) {
		const metaPath = path.join(releasesDir, metaFile);
		const meta = yaml.load(fs.readFileSync(metaPath, 'utf8'));

		for (const entry of meta.files || []) {
			const file = path.join(releasesDir, entry.url);
			if (!fs.existsSync(file)) {
				throw new Error(`${metaFile} 引用的文件不存在：${entry.url}`);
			}
			entry.sha512 = sha512Base64(file);
			entry.size = fs.statSync(file).size;

			// 仅重建构建时产出过 blockmap 的产物（没有则无需生成）
			if (fs.existsSync(`${file}.blockmap`)) {
				await buildBlockMap(file, 'gzip', `${file}.blockmap`);
				console.log(`[regen] blockmap 已重建：${entry.url}.blockmap`);
			}
			console.log(`[regen] ${entry.url}：sha512/size 已按签名后文件重算`);
		}

		// 顶层 path + sha512 是 electron-updater 的主入口，必须与 files[] 一致
		if (meta.path) {
			meta.sha512 = sha512Base64(path.join(releasesDir, meta.path));
		}

		fs.writeFileSync(metaPath, yaml.dump(meta));
		console.log(`[regen] ${metaFile} 已更新`);
	}
}

main().catch((err) => {
	console.error('[regen] 失败：', err);
	process.exit(1);
});
