# Changelog

## [3.15.0](https://github.com/ocsjs/ocs-desktop/compare/v3.14.1...v3.15.0) (2026-12-26)


### ✨ 新功能

* **setting:** 新增软件自动更新开关 ([f825629](https://github.com/ocsjs/ocs-desktop/commit/f825629cf8ac22add579662603c9b023bf330674))


### 🐛 问题修复

* macOS 更新改为引导式手动安装，修复 ZIP file not provided（[#121](https://github.com/ocsjs/ocs-desktop/issues/121)） ([c945659](https://github.com/ocsjs/ocs-desktop/commit/c9456598221044f621cb2e78f234520ce5394fae))


### ♻️ 重构

* **common:** 静态配置字段改由默认值对象自动推导 ([0769d7c](https://github.com/ocsjs/ocs-desktop/commit/0769d7c7a9157121cac7cd1fbe77e910c4d7a2ef))
* **store:** 默认配置统一收归主进程，渲染层仅引用 ([fdc1a2b](https://github.com/ocsjs/ocs-desktop/commit/fdc1a2b348edcd2e2e5ce358fc77f0829fe201b2))

## [3.14.1](https://github.com/ocsjs/ocs-desktop/compare/v3.14.0...v3.14.1) (2026-12-19)


### 🐛 问题修复

* **ocs:** 统一 easy-us 运行时并增加配置回退 ([6bfcdd6](https://github.com/ocsjs/ocs-desktop/commit/6bfcdd66c9369922f0bea489af07233aafa2f25d))


### ⚡ 优化改进

* 优化软件脚本配置布局，防止宽度不够展示 ([30404ae](https://github.com/ocsjs/ocs-desktop/commit/30404ae8663d3a210d9d6628259032e2110d2a9c))
* 移动软件设置中的版本号至更新日志界面，防止用户和脚本版本产生认知冲突 ([df6bff0](https://github.com/ocsjs/ocs-desktop/commit/df6bff0918144167fef6f193e7b9c57a6bf81867))
* 适配新版智慧树自动登录 ([df015f3](https://github.com/ocsjs/ocs-desktop/commit/df015f35e048b8ec7d15c217a5c4cc815dd647d8))

## [3.14.0](https://github.com/ocsjs/ocs-desktop/compare/v3.13.0...v3.14.0) (2026-12-11)


### ✨ 新功能

* 支持浏览器语言切换与跟随系统 ([94dcf76](https://github.com/ocsjs/ocs-desktop/commit/94dcf760d80c9e97f7bdea25c8c534d13df14d2d))


### 🐛 问题修复

* **ocr:** 修复 Linux 端 OCR 调用路径并解除打包流水线阻塞 ([fae6c19](https://github.com/ocsjs/ocs-desktop/commit/fae6c19938a72d41bd60805c6dd42dddfdfd1a9d))
* **ocr:** 修复 Linux 端 OCR 调用路径并解除打包流水线阻塞 ([bd48f73](https://github.com/ocsjs/ocs-desktop/commit/bd48f73835fffd680708c1bf2b3e6b7d3bde80bb))
* 修复旧浏览器实例脚本版本解析与更新 ([c90f596](https://github.com/ocsjs/ocs-desktop/commit/c90f59667c1ef2c70c9c741cea0e998c8db98da1))
* 脚本市场中文名脚本 code_url 未 URL 编码导致请求被 CDN 拒绝 ([8a3a98d](https://github.com/ocsjs/ocs-desktop/commit/8a3a98d6167d24b7bab005403e41ce714880a986)), closes [#118](https://github.com/ocsjs/ocs-desktop/issues/118)


### ⚡ 优化改进

* 优化设置界面布局 ([79cd43c](https://github.com/ocsjs/ocs-desktop/commit/79cd43cc116ad1b1fb5a46e6b456facbc7ec3662))
* 使用内置拓展中的图标替代拓展网络图标加载 ([2d4a664](https://github.com/ocsjs/ocs-desktop/commit/2d4a664fa4e100c1c6552e80bb29aeed13907bd5))
* 基本设置支持检查更新与查看日志 ([b3e49ac](https://github.com/ocsjs/ocs-desktop/commit/b3e49ac4f793cf97c2f5e42b17a0c348a040e619))

## [3.13.0](https://github.com/ocsjs/ocs-desktop/compare/v3.12.0...v3.13.0) (2026-12-07)


### ✨ 新功能

* **signpath:** 增加构建后签名模式（trusted build system 流程） ([676b5c1](https://github.com/ocsjs/ocs-desktop/commit/676b5c169104b8914433c636e0c3043e8e837f50))


### 🐛 问题修复

* **app:** 修复启动时 getPath('logs') 抛错导致主进程崩溃 ([806f20c](https://github.com/ocsjs/ocs-desktop/commit/806f20cb86ed9981cb76ed484af79d31ab1a9a94)), closes [#105](https://github.com/ocsjs/ocs-desktop/issues/105)
* 修复ipc系统重构后自动化程序无法打开问题 ([9c97c24](https://github.com/ocsjs/ocs-desktop/commit/9c97c24c6fed0b9f3cdad26aaf7c7e5ab9527737))


### ⚡ 优化改进

* 将 release 改为每次都发布 ([226687a](https://github.com/ocsjs/ocs-desktop/commit/226687a391d321c84ff4b38088d7601d93736f67))
* 支持手动触发 Release Tag 工作流 ([5a29528](https://github.com/ocsjs/ocs-desktop/commit/5a295287fbd4ca38059e1e6ba3d3434d7ef46b41))

## [3.12.0](https://github.com/ocsjs/ocs-desktop/compare/v3.11.1...v3.12.0) (2026-12-02)


### ✨ 新功能

* 公告弹窗支持富文本渲染（复用 notify 白名单消毒器，img/video 限宽防溢出） ([be0c1a4](https://github.com/ocsjs/ocs-desktop/commit/be0c1a4c0ea6a165f0df4543eb266182fee60aba))
* 内置浏览器文件完整性校验与启动修复引导 ([df8535c](https://github.com/ocsjs/ocs-desktop/commit/df8535cc2f15207777076988e26f3aff2c475f76))


### 🐛 问题修复

* 分块下载调优——并发 6→3、分块 4MB→8MB、目标分块数 ~9，空闲超时 60s→30s ([46d4c78](https://github.com/ocsjs/ocs-desktop/commit/46d4c788e58a933e40800f02eceac2cf4d22f3c2))


### ⚡ 优化改进

* upgrader-stub 重制为 NetUtils 下载 + 静态进度页 + 官网兜底链接 ([88aa183](https://github.com/ocsjs/ocs-desktop/commit/88aa18360953ac5c8f068de3297e11c04c5f52fe))
* 初始化/升级引导小窗静态化，抽离通用无边框小窗工厂 ([2c5b878](https://github.com/ocsjs/ocs-desktop/commit/2c5b878ae2c7d806344ddb7625dd0aaf8ac98bd9))


### 💄 样式更新

* prettier 格式化小窗工厂与静态页样式 ([5acd135](https://github.com/ocsjs/ocs-desktop/commit/5acd135fafc4b904c2d731731d983c92becd029a))
* 优化简洁模式浏览器卡片边框与布局 ([a30a6c4](https://github.com/ocsjs/ocs-desktop/commit/a30a6c4af0db81cb33934bf08ea65e7b0a0696e2))
* 修复 eslint 未使用变量告警（init.status 冗余导入 / global.d.ts 全局扩展豁免） ([34583c7](https://github.com/ocsjs/ocs-desktop/commit/34583c7f5de5349f1155f5c9be6c33390721bab7))

## [3.11.1](https://github.com/ocsjs/ocs-desktop/compare/v3.11.0...v3.11.1) (2026-11-27)


### 🐛 问题修复

* **signpath:** 适配 electron-builder 26 自定义签名配置与钩子签名 ([f3885bd](https://github.com/ocsjs/ocs-desktop/commit/f3885bd1038621764f838e7bbe7cf87920bdea17))

## [3.11.0](https://github.com/ocsjs/ocs-desktop/compare/v3.10.0...v3.11.0) (2026-11-26)


### ✨ 新功能

* **browser:** 新建浏览器按钮增加创建中加载态，防止重复点击 ([788896b](https://github.com/ocsjs/ocs-desktop/commit/788896bc2d0a7caa2cfc896cf5ebba0366bd18c2))
* **init:** 内置浏览器下载支持「切换为高速下载」 ([9bf5827](https://github.com/ocsjs/ocs-desktop/commit/9bf58279e101f2564aae60a3b267009db301c4ba))
* 会话状态保持（Cookie 快照内存存储 + 启动注入恢复） ([53c837e](https://github.com/ocsjs/ocs-desktop/commit/53c837ecfd0bd1a069100df014eb352a19d6f5e6))
* 增加Windows-Zip版本安装包构建上传 ([931ec8f](https://github.com/ocsjs/ocs-desktop/commit/931ec8fd0f30744b9741967936644a8fb1cbb071))
* 导航页自定义网站位置可配置与快捷访问紧凑化 ([5ec43cf](https://github.com/ocsjs/ocs-desktop/commit/5ec43cfccec7b4b81de545532fac41071c2b945b))


### 🐛 问题修复

* **init:** dev 模式 loading 窗口误读过期构建产物 ([0981e87](https://github.com/ocsjs/ocs-desktop/commit/0981e8756d5a20d64dcb84aae9774a8b7471fb63))
* 回流 win7 分支发现的通用修复与改进 ([e859cf9](https://github.com/ocsjs/ocs-desktop/commit/e859cf93f44289f1ad0c0ce678a1033edb538b1f))
* 移除 process.ts 中悬空的 browser-repair 引用恢复 CI typecheck ([084d2f4](https://github.com/ocsjs/ocs-desktop/commit/084d2f48c9534306fbb16771e128aca5ac63be12))


### ⚡ 优化改进

* **browser:** 启动前置检查下沉 Process.launch，点击即入启动态并防重入 ([f5b1677](https://github.com/ocsjs/ocs-desktop/commit/f5b1677fa457f6e21419fb3d5228b099adc263ec))
* 优化快捷导航页样式 ([9f24080](https://github.com/ocsjs/ocs-desktop/commit/9f240800239913f591db9a4f94c2b381022cc3a0))


### 💄 样式更新

* 代码格式化 ([2a61993](https://github.com/ocsjs/ocs-desktop/commit/2a619931043ff08087cf0e3d9008e0d3e13af6ec))

## [3.10.0](https://github.com/ocsjs/ocs-desktop/compare/v3.9.1...v3.10.0) (2026-11-23)


### ✨ 新功能

* **app-center:** 新增内置拓展卡片区（版本/描述/许可证展示与单选安装），废弃远程 extensions 组加载 ([a16b091](https://github.com/ocsjs/ocs-desktop/commit/a16b091b6dbac93a412423a60126fcc7afae7cdc))
* **common:** 网络加速新增三个适配平台 ([7aa9d92](https://github.com/ocsjs/ocs-desktop/commit/7aa9d92dba780ed6faa4f32183330aa1b3de5e2e))
* **contract:** 建立 IPC 契约「实现即真相源」生成管线 ([9086af6](https://github.com/ocsjs/ocs-desktop/commit/9086af6a45b39ff29b1857f0e583c48c682f7db1))
* **extensions:** scriptcat 升级 1.5.1，内置清单透传展示元数据（描述/图标） ([4e8f97b](https://github.com/ocsjs/ocs-desktop/commit/4e8f97b9e176702640ea6d6f59743f506ac8d688))
* **extensions:** 内置拓展新增卸载/安装检测能力，收敛独立命名空间 api（list/install/remove/isinstalled/verifyintegrity） ([4051ce2](https://github.com/ocsjs/ocs-desktop/commit/4051ce2864cc24b21544cd0fa1fbef1b2cbc875e))
* **ipc:** 注册 bridge.bundledextensions 独立命名空间，下线 methods 旧平铺 api ([93b4f87](https://github.com/ocsjs/ocs-desktop/commit/93b4f8741c3d1ac697647f1b1e6c5d198730d450))
* **ipc:** 注册框架集中至 src/ipc 并注入 bridge 门面（旧面并存） ([bfa85ab](https://github.com/ocsjs/ocs-desktop/commit/bfa85ab04ccb8c53c80709e14b6554878added8a))
* **net:** 新增 NetUtils 统一网络层并迁移全部消费方 ([00196a4](https://github.com/ocsjs/ocs-desktop/commit/00196a43f7f577e63cb9cff3d9cdbfc1e44b47e7))
* **setting:** 脚本配置修改后自动开启同步并在离开时提示 ([15757bd](https://github.com/ocsjs/ocs-desktop/commit/15757bdb2540465e349c414462a0481dd0d24e7d))
* **web:** 全部 IPC 调用点迁移至 bridge 统一门面并删除旧 remote 访问层 ([53ade39](https://github.com/ocsjs/ocs-desktop/commit/53ade39b4345cc0e91aa6029b8a22fda420d4282))
* **worker:** 迁移脚本工作进程至 utilityProcess 托管 ([efffadc](https://github.com/ocsjs/ocs-desktop/commit/efffadc32e81b9a24e57ad3ca059403c61d217c4))
* 关闭确认弹窗增加强制退出倒计时，渲染层接管关闭流程时取消主进程看门狗 ([a9c7dca](https://github.com/ocsjs/ocs-desktop/commit/a9c7dcaefbd7135749aa6210344e89519f4d3b83))
* 初始化窗口交互与界面优化（a-result 布局、拖拽移动、关闭确认流程） ([74f0ee8](https://github.com/ocsjs/ocs-desktop/commit/74f0ee82cb6bdc236248c31637236bf3782b622d))


### 🐛 问题修复

* **app:** 修复 getCurrentWebContents 空窗口崩溃 ([357334d](https://github.com/ocsjs/ocs-desktop/commit/357334da288fa94aacd8355b2f1d98ca0fd6635a))
* **app:** 修复 initStore 与 remoteRegister 启动竞态（Bug1） ([10e3e12](https://github.com/ocsjs/ocs-desktop/commit/10e3e1298bbb5aeb9594d2955e2c855f18ea2a18))
* **app:** 修复 second-instance 窗口销毁后恢复崩溃 ([4a6fe17](https://github.com/ocsjs/ocs-desktop/commit/4a6fe17dcdfa231a27cd3f6baf57d128fcd34ac6))
* **app:** 修复构建产物直跑时三类路径解析失败（Bug2） ([b9e5913](https://github.com/ocsjs/ocs-desktop/commit/b9e59139a06415203d07a0fcd370d2d3f1b4dbef))
* **common:** 修复 normalizeUrl 误判 localhost:port 为自带协议（Bug4） ([ab4c0fa](https://github.com/ocsjs/ocs-desktop/commit/ab4c0fa4a7f319233ca3e2e53f990ec64490862c))
* **store:** 新增 store facade 根治 conf 副本写入静默丢失 ([2771f78](https://github.com/ocsjs/ocs-desktop/commit/2771f783d4e9a1d6a60192bce1623538a757e710))
* **web:** 修复 getMetaUrl 携带额外查询参数时 meta 链接生成失效（Bug5） ([97015ac](https://github.com/ocsjs/ocs-desktop/commit/97015ac1fd0fd8c9756d476a5885a087e369acbc))
* **worker:** 修复 ocs-action 未知动作导致 worker 抛出 TypeError ([472a494](https://github.com/ocsjs/ocs-desktop/commit/472a49457619b04cfdd1db416455d775764e19fd))
* **worker:** 修复浏览器内存测量对死 PID 报错并弹错误弹窗 ([26c8d9b](https://github.com/ocsjs/ocs-desktop/commit/26c8d9b2f6457dcbf734f74a5f44860ee43b3703))
* **worker:** 修复过期关闭兜底误杀重启浏览器致自动关闭 ([89704a3](https://github.com/ocsjs/ocs-desktop/commit/89704a33adf02ef7c22823005f9784b9aa0988ed))
* 修复mac版fuse改写后未重签导致启动即被内核SIGKILL ([ee71bce](https://github.com/ocsjs/ocs-desktop/commit/ee71bce626a8d48b26e943caa74b3b6b754599f6))
* 修复应用中心安装应用并删除后没有重置状态的问题 ([eaf0095](https://github.com/ocsjs/ocs-desktop/commit/eaf00959bd51fb4fe1a60ceb2e6509176c0f11c3))
* 修复篡改猴拓展安装脚本报错问题 ([5bf01c6](https://github.com/ocsjs/ocs-desktop/commit/5bf01c629908a975c58c2a100786a7d97a0d0541))


### ⚡ 优化改进

* 优化OCS配置弹窗显示 ([2f3f654](https://github.com/ocsjs/ocs-desktop/commit/2f3f6549ff0657112243bd062cf5fc16f5a3c2b8))
* 更新项目开发文档和对 Agents 工具规范适配 ([7e7ba47](https://github.com/ocsjs/ocs-desktop/commit/7e7ba473aa143f14506fe62d420312cdb9ad5ae2))


### ♻️ 重构

* **ipc:** 拆除旧 remote 面与同步调用通道 ([a034185](https://github.com/ocsjs/ocs-desktop/commit/a034185ad3af84f70fcf51fe1a32777a945faadb))
* **web:** 拓展加载逻辑迁移至 bridge.bundledextensions 域 ([fe31153](https://github.com/ocsjs/ocs-desktop/commit/fe311531689a19c9ef48dd3ad4d9107ea5b0df00))
* 主窗口启用 sandbox/contextIsolation 安全基线 ([39f6bb9](https://github.com/ocsjs/ocs-desktop/commit/39f6bb96d350368286a69677a6663dae5459fc58))


### 💄 样式更新

* 优化网络脚本搜索结果弹窗样式 ([12d783a](https://github.com/ocsjs/ocs-desktop/commit/12d783aca7b1b3a4b7e3ca92f26c1b2f853adc95))
* 修复 pre-push 钩子 lint 阻塞 ([8932198](https://github.com/ocsjs/ocs-desktop/commit/893219820f30f4c80768ae5ff557bc8331d1b3b6))
* 修复 pre-push 钩子 lint 阻塞并移除 void 调用语法 ([b94ca47](https://github.com/ocsjs/ocs-desktop/commit/b94ca479eff44ba5edcdd60a8814cb67ee415830))
* 格式化与类型写法整理 ([aff55a5](https://github.com/ocsjs/ocs-desktop/commit/aff55a5f0b8e73a0d94cf2494c83fa8b90b83138))

## [3.9.1](https://github.com/ocsjs/ocs-desktop/compare/v3.9.0...v3.9.1) (2026-11-03)


### 🐛 问题修复

* 修复后台运行无法关闭、以及托盘图标模糊的问题 ([6dae148](https://github.com/ocsjs/ocs-desktop/commit/6dae1482173250bc164b6195bda33b6cca373ba4))


### ⚡ 优化改进

* 优化错误信息处理 ([d20e4cd](https://github.com/ocsjs/ocs-desktop/commit/d20e4cd3d4b2eced587d8c56c492cd2339cfda1d))
* 增加网络缓存文件夹显示按钮 ([531c5a7](https://github.com/ocsjs/ocs-desktop/commit/531c5a7878bf3911b951c3d9f655d2e41448868c))
* 更新软件信息接口为V2 ([0898776](https://github.com/ocsjs/ocs-desktop/commit/08987763e8ddf0be0bfed1aec132e10fb0f37730))
* 移除可用浏览器检测，并禁用切换浏览器功能，固定路径为内置浏览器 ([7d81cc9](https://github.com/ocsjs/ocs-desktop/commit/7d81cc99b1d8167187d5946cd993672bc2a337bb))
* 移除更新日志头部changelog字样 ([d994521](https://github.com/ocsjs/ocs-desktop/commit/d9945216bb608c4054fba661fd64309bdf734b0b))

## [3.9.0](https://github.com/ocsjs/ocs-desktop/compare/v3.8.0...v3.9.0) (2026-11-02)


### ✨ 新功能

* ocr 三选一与验证码手动模式 ([650ab9f](https://github.com/ocsjs/ocs-desktop/commit/650ab9f17c1f90a70e07a8d9bc56ad76652236ff))
* **web:** 专业模式浏览器面板新增缩略图推流 ([ea0caf0](https://github.com/ocsjs/ocs-desktop/commit/ea0caf0d591f4a49e84a49b71a674709da07ed18))
* **web:** 标题栏居中显示当前界面标题 ([e67d5c8](https://github.com/ocsjs/ocs-desktop/commit/e67d5c81e9e3d4c4b28f25c12ce2c03aac6f11e6))
* 下载流程门控、crx 检测提示与双向同步修复 ([5d62129](https://github.com/ocsjs/ocs-desktop/commit/5d621295f7788163f3d4b7cafb40570c9a637470))
* 开发者设置自动化程序管理与资源检测优化 ([47ede7f](https://github.com/ocsjs/ocs-desktop/commit/47ede7f5b8e4484f4229d1c4bb569f2af4286072))
* 站点级网络缓存加速与缓存管理 ([b6a8281](https://github.com/ocsjs/ocs-desktop/commit/b6a8281f59c6fe682caa98bca4ca3cce2a4ff55d))
* 系统自动化可视化点击与页面停留 ([fbdfae9](https://github.com/ocsjs/ocs-desktop/commit/fbdfae9d0ca078a240dc35573a1264edb592e261))
* 自动化程序超时改为按脚本声明，OCR 脚本延长至 3 分钟 ([9e948f7](https://github.com/ocsjs/ocs-desktop/commit/9e948f74e5570394fc6fd53de4ad7c2bc1b77f63))


### 🐛 问题修复

* **web:** 修复右键菜单溢出产生外层滚动条并挤压渲染区域 ([648ad61](https://github.com/ocsjs/ocs-desktop/commit/648ad613f753fd504aeda4adcfe3efd2742c2326))
* **web:** 修复日志输出终端滚动问题 ([7da110b](https://github.com/ocsjs/ocs-desktop/commit/7da110b4f88e6c8fed122990a30b7544f7a602f2))
* **web:** 简洁模式右键菜单优化 ([ef2bbf5](https://github.com/ocsjs/ocs-desktop/commit/ef2bbf5f397fc4aa0275ff8da92b56a1622f3040))
* 仅启动拓展路径含空格被 shell 截断 ([589b953](https://github.com/ocsjs/ocs-desktop/commit/589b9535c6b8456fa31efe8fad141b653a202781))
* 修复 OCS 配置面板卡死冻结，easy-us 改为依赖化固定版本 ([807d2ff](https://github.com/ocsjs/ocs-desktop/commit/807d2ff1dd45352abce91c4162c73ec38a3f1464))
* 修复快捷导航界面无法滚动的BUG ([e83eeb6](https://github.com/ocsjs/ocs-desktop/commit/e83eeb66d4a936e02600c5a468beecd800377b3a))
* 白屏兜底与渲染容错，easy-us 升级 1.1.2 ([0281920](https://github.com/ocsjs/ocs-desktop/commit/02819203ac14e6c1efb0172f98a902642dc86b54))
* 脚本安装链路修复（同标签重定向竞态/精确匹配/TM 选择器/SW 稳定等待） ([4f546d1](https://github.com/ocsjs/ocs-desktop/commit/4f546d1937391668e391434f650fc8c1510b2bf6))


### ⚡ 优化改进

* 增加导航页标签加载动效 ([246621f](https://github.com/ocsjs/ocs-desktop/commit/246621f9827999391a9e75b782b0567773a2d15e))

## [3.8.0](https://github.com/ocsjs/ocs-desktop/compare/v3.7.0...v3.8.0) (2026-10-31)


### ✨ 新功能

* **setting:** 脚本配置界面改为侧边栏 + 手风琴左右布局 ([743c136](https://github.com/ocsjs/ocs-desktop/commit/743c1363f042a0ff90b5e13cb44688647ea837c3))
* **web:** 浏览器面板改为抽屉并优化布局 ([ca2024a](https://github.com/ocsjs/ocs-desktop/commit/ca2024a954d98effe1305f2961da2d36366be5ad))
* 内置拓展随包分发体系（钉值构建 + asar 释放 + 完整性校验 + 下载兜底） ([aed2e93](https://github.com/ocsjs/ocs-desktop/commit/aed2e9356a184570182299fa36eaf9af1054c8e7))
* 拓展启动链路加固与脚本安装页精确定位 ([dbb3609](https://github.com/ocsjs/ocs-desktop/commit/dbb360976eb214b0166d6545a85edd2bcaf0d1bf))
* 系统自动化程序框架与静态流程迁移 ([e75def0](https://github.com/ocsjs/ocs-desktop/commit/e75def0b65cc923f2487924e4a8a871812f98395))
* 脚本列表前端优化（启用状态语义 / 同名检测 / 同步提示） ([895e8fe](https://github.com/ocsjs/ocs-desktop/commit/895e8fec7a06ae42e6c576af1053013b61bd9a83))
* 脚本列表双向同步（删除/停用状态对齐脚本管理器） ([b460b80](https://github.com/ocsjs/ocs-desktop/commit/b460b805d5ee1b6a7ddbba3df6b19665931c2453))
* 资源监控浮层 tooltip 数值明细，设置项简化 ([1013c0b](https://github.com/ocsjs/ocs-desktop/commit/1013c0b200ed9e80e72a2385289eb3eb8f6e04b1))


### 🐛 问题修复

* **linux:** deb 依赖兼容 t64 变体，更新提示与自动重启适配 ([531a615](https://github.com/ocsjs/ocs-desktop/commit/531a6159f7942707421e836982c25ecc09b9f887))
* 脚本下载与安装链路修复（URL 归一化 / 离线降级 / 损坏条目修复） ([4a1b9b9](https://github.com/ocsjs/ocs-desktop/commit/4a1b9b9e5590a84b2d9826e799f6aba272354b06))
* 远程请求默认 15s 超时，避免 TCP 挂起等待系统级超时 ([07a7f5a](https://github.com/ocsjs/ocs-desktop/commit/07a7f5a7fb966c1d7b856cb7e4880293ac8c71d0))
* 适配脚本猫 API 结构变更，修复脚本搜索安装全部失效 ([f0d3dec](https://github.com/ocsjs/ocs-desktop/commit/f0d3decab7657754953ad8e067be10bafbbab46d))

## [3.7.0](https://github.com/ocsjs/ocs-desktop/compare/v3.6.0...v3.7.0) (2026-10-30)


### ✨ 新功能

* **setting:** 脚本配置界面改为手风琴面板展示 ([7bf3180](https://github.com/ocsjs/ocs-desktop/commit/7bf31804bf458de7f1b991e3486490214271b73e))
* 启用 asar 打包（历史禁用原因已失效） ([57729c0](https://github.com/ocsjs/ocs-desktop/commit/57729c00b4a9f77682c5f0f3e4cb5e3c978fd10d))
* 浏览器启动预检测（内存/CPU）与批量启动智能拦截 ([8e90844](https://github.com/ocsjs/ocs-desktop/commit/8e908441f88ae0fe0ad108971ae14df13109f046))
* 浏览器资源实测统计、右下角监控浮层与内存/资源设置开关 ([1a4990c](https://github.com/ocsjs/ocs-desktop/commit/1a4990c5ad4b49014eb09a03937eba003be0ac6f))


### 🐛 问题修复

* **linux:** 修复打包版浏览器启动失败与 deb 打包问题 ([c1511d1](https://github.com/ocsjs/ocs-desktop/commit/c1511d1b8a55ea08e827099f697acf3166d1336b))
* **title:** 修复标题栏下拉菜单 hover 展开延迟 ([3657af2](https://github.com/ocsjs/ocs-desktop/commit/3657af294ea646ed8a4c36cf4ca7b1c7e055ee55))
* 点击 SVG 图标出现浏览器默认焦点框（Linux 下呈黄色描边） ([4895bc1](https://github.com/ocsjs/ocs-desktop/commit/4895bc16d511d0a29bf0985b9d0c157ff14a0aa7))


### ⚡ 性能优化

* 优化简洁模式浏览器操作简介 ([6d437d0](https://github.com/ocsjs/ocs-desktop/commit/6d437d0c90ca538985aba05e4d6d465f067f1552))
* 优化系统资源统计监控浮层文案 ([202485d](https://github.com/ocsjs/ocs-desktop/commit/202485dc75e3c5e1746939eb7773ede3369b8b73))


### ♻️ 重构

* t 函数迁移至 utils/langs.ts，新增 t.html 净化变体防 XSS ([617a733](https://github.com/ocsjs/ocs-desktop/commit/617a73365c3e931c19b7893ed9a1e099452f7563))
* 简洁/专业模式切换按钮改为纯图标 + tooltip ([582da96](https://github.com/ocsjs/ocs-desktop/commit/582da96816caed020a2ec2fd911f3d3b3dadbf02))
* 软件路径与重置设置迁移至开发者界面，浏览器增强文案接入语言包 ([e2a62e6](https://github.com/ocsjs/ocs-desktop/commit/e2a62e6567d4ccb009fa7c3ec01c9b8ddbcfe6f6))

## [3.6.0](https://github.com/ocsjs/ocs-desktop/compare/v3.5.0...v3.6.0) (2026-10-28)


### ✨ 新功能

* 图标体系统一为 Lucide（lucide-vue-next），获得组件级导入与代码补全 ([d1270a7](https://github.com/ocsjs/ocs-desktop/commit/d1270a7725c0e17ecc41461ebe5f77bee0720f1e))
* 新手引导完成步骤显示绿色打勾图标，文案改为「环境自动准备」 ([6251dcd](https://github.com/ocsjs/ocs-desktop/commit/6251dcdb44f3b43805a310189090dbb38022da52))
* 环境系统被动化重构——启动浏览器时自动检测补全，移除主动初始化焦虑入口 ([c69a8ad](https://github.com/ocsjs/ocs-desktop/commit/c69a8adb113e3b3d97c0937a91ace81692ccfe6e))


### 🐛 问题修复

* **linux:** 纯 Wayland 环境下内置浏览器无法启动 ([b54c596](https://github.com/ocsjs/ocs-desktop/commit/b54c596c24ed7759449725632aa80edb489fb049))
* 修正 CHANGELOG 版本段落顺序并补回 H1 标题 ([52bc8ed](https://github.com/ocsjs/ocs-desktop/commit/52bc8ed1cd2a607f956ab106bf9fb02ec8601fb5))
* 移除无用vite构建文件，防止图标被误删除 ([3c5c22c](https://github.com/ocsjs/ocs-desktop/commit/3c5c22c7c4052cd703c64846e98c1ebe7337b90e))


### ⚡ 性能优化

* 优化新建浏览器卡片文案 ([8b0319c](https://github.com/ocsjs/ocs-desktop/commit/8b0319c90fccedcaabd6616490a18bc0e7f4aca3))
* 更新日志弹窗切换为与 electron-updater 同源的 CHANGELOG.md，弹窗标题居中统一样式 ([da2c1b4](https://github.com/ocsjs/ocs-desktop/commit/da2c1b4b3a6f87b7fef487e5a34dbab2a47110cd))


### 💄 样式更新

* 优化设置侧边栏宽度 ([b5bc9ae](https://github.com/ocsjs/ocs-desktop/commit/b5bc9ae44848b5d83cbf4c3e90f004f42e3899aa))

## [3.5.0](https://github.com/ocsjs/ocs-desktop/compare/v3.4.1...v3.5.0) (2026-10-27)


### ✨ 新功能

* **ci:** 统一安装包存储到单一更新目录，消除重复上传与双倍存储 ([0e6f0ed](https://github.com/ocsjs/ocs-desktop/commit/0e6f0ed4132811a3740b12ccf6d8cb562b7e49eb))
* **linux:** 升级 Electron 43，无边框不透明窗口实现原生圆角与系统阴影 ([77c7237](https://github.com/ocsjs/ocs-desktop/commit/77c723753abca3ddb10aa9f82f0ef348776e044d))

## [3.5.0](https://github.com/ocsjs/ocs-desktop/compare/v3.4.1...v3.5.0) (2026-10-27)


### ✨ 新功能

* **ci:** 统一安装包存储到单一更新目录，消除重复上传与双倍存储 ([0e6f0ed](https://github.com/ocsjs/ocs-desktop/commit/0e6f0ed4132811a3740b12ccf6d8cb562b7e49eb))
* **linux:** 升级 Electron 43，无边框不透明窗口实现原生圆角与系统阴影 ([77c7237](https://github.com/ocsjs/ocs-desktop/commit/77c723753abca3ddb10aa9f82f0ef348776e044d))

## [3.4.1](https://github.com/ocsjs/ocs-desktop/compare/v3.4.0...v3.4.1) (2026-10-27)


### 🐛 问题修复

* **linux:** 窗口增加外阴影与边距，修复白色背景下边缘无法分辨 ([f204fd2](https://github.com/ocsjs/ocs-desktop/commit/f204fd22095e58c6e412cb40bfe4c27089879ee8))


### 💄 样式更新

* 优化更新进度条、和更新日志显示样式 ([875ac9c](https://github.com/ocsjs/ocs-desktop/commit/875ac9c0767efcfd3ae8ec46a3520a045d9ebc7e))
* 归一化 ipc.ts/notify.ts 格式（prettier） ([2037ac3](https://github.com/ocsjs/ocs-desktop/commit/2037ac300b3f643ce4377964d3d065f9d968e960))

## [3.4.0](https://github.com/ocsjs/ocs-desktop/compare/v3.3.0...v3.4.0) (2026-10-25)


### ✨ Features

* 发布闸门嵌回 build.yml 内嵌审批，独立工作流降为补发通道 ([4f3734f](https://github.com/ocsjs/ocs-desktop/commit/4f3734f50d1ea06ed55bac3c91b294eea3d085fa))


### 🐛 Bug Fixes

* 发布闸门 gh 调用补 --repo 参数 ([a310e12](https://github.com/ocsjs/ocs-desktop/commit/a310e1200772e9bc4f75d9d4b920b0dc3b9eff06))

## [3.3.0](https://github.com/ocsjs/ocs-desktop/compare/v3.2.0...v3.3.0) (2026-10-25)


### ✨ Features

* 发布闸门改为独立手动触发工作流 publish-update.yml ([c7304f1](https://github.com/ocsjs/ocs-desktop/commit/c7304f1bf76bd6e85875f4f2b145c4c28702b261))


### 🐛 Bug Fixes

* 修正 CHANGELOG 版本段落顺序 ([c9ffde9](https://github.com/ocsjs/ocs-desktop/commit/c9ffde9a672209bc2fccbce78e98a3e9cbe2c928))

## [3.2.0](https://github.com/ocsjs/ocs-desktop/compare/v3.1.0...v3.2.0) (2026-10-25)


### ✨ Features

* 开发模式（pnpm dev）下软件重启改为引导手动重跑终端 ([8e65b04](https://github.com/ocsjs/ocs-desktop/commit/8e65b04d3ab234977f723ce305b7a54507613ba4))
* 开发者设置独立子界面，新增软件辅助/下载优化/数据加密开关 ([ea444ba](https://github.com/ocsjs/ocs-desktop/commit/ea444ba59c8a6ff62b89e3332e6f797d8b475dd7))
* 支持 AppImage 桌面入口集成与 Linux 密钥环运行时检测 ([3acfa26](https://github.com/ocsjs/ocs-desktop/commit/3acfa26feec21a667746493d44927263824b8b4c))
* 新增 deb 打包目标并声明 Linux 密钥环依赖 ([b35c9bb](https://github.com/ocsjs/ocs-desktop/commit/b35c9bb76c98167c3f4fefe0681f68caa5c16c50))
* 新增 OCR 识别模块三平台打包工程（CLI + CI 工作流 + Release 上传） ([f1d5060](https://github.com/ocsjs/ocs-desktop/commit/f1d506006092544acda90a5f9222e00f31fae2ff))
* 统一下载器（分块并发 + 断点续传）并合并应用中心遮罩层 ([baac962](https://github.com/ocsjs/ocs-desktop/commit/baac962283572cbf08d8c4882d4026e2c8b418c6))
* 自动化程序 OCR 依赖改为启动后非阻塞提示与一键安装 ([9ffc8b2](https://github.com/ocsjs/ocs-desktop/commit/9ffc8b268f556fe125eb934a89e94f53b44bfe9d))


### 🐛 Bug Fixes

* **test:** electron mock 补充 app.whenReady 适配加密初始化时序 ([dc528c2](https://github.com/ocsjs/ocs-desktop/commit/dc528c22d47fdd16d8bbc7010c9a65950273b9fc))
* **test:** 修正软链测试夹具——adm-zip 无法构造 S_IFLNK 条目 ([8bb740e](https://github.com/ocsjs/ocs-desktop/commit/8bb740e52df00a902a70de5de7a581a0649bdf64))
* 修复全平台主密钥被误判明文存储的严重问题 ([fb96477](https://github.com/ocsjs/ocs-desktop/commit/fb96477cd299ed34426c42823d1d98b6bf2949a6))
* 平台专属资源下载门控，修复 Linux 误装 win32 OCR 包导致检测不到 ([57b5748](https://github.com/ocsjs/ocs-desktop/commit/57b5748d5fdcf5f78ffcb2830a37b742da6e08bc))
* 环境检测跳过目录形态的 manifest.json，避免 EISDIR 弹错 ([561797c](https://github.com/ocsjs/ocs-desktop/commit/561797c55c7e2d1c851239649eadff7c0a47f5cf))
* 重写统一解压管线，修复 macOS OCR 软链丢失与 Windows 初始化 rename EPERM ([c9a4919](https://github.com/ocsjs/ocs-desktop/commit/c9a4919772f207a85e28404c53394326d76771bb))


### ♻️ Refactoring

* 解压主体换用 extract-zip，移除 unzipper ([6b7a71b](https://github.com/ocsjs/ocs-desktop/commit/6b7a71be75b1653cace8d22fbf44ca01009796b2))

## [3.1.0](https://github.com/ocsjs/ocs-desktop/compare/v3.0.1...v3.1.0) (2026-10-22)


### ✨ Features

* **ci:** 添加 CI 和安全检查工作流 ([5321b94](https://github.com/ocsjs/ocs-desktop/commit/5321b94172a17cf742ee298e30082eef45f4453a))
* **linux:** 置顶按钮动态避让控制按钮并适配 Linux 风格 ([46bc2e1](https://github.com/ocsjs/ocs-desktop/commit/46bc2e15763eb99a990583c3728f87362f708949))
* **linux:** 透明窗口 + CSS 圆角，修正控制按钮布局 ([1b2f7aa](https://github.com/ocsjs/ocs-desktop/commit/1b2f7aab78ec97071e52a31f70511e1f69b82d99))
* mac 平台顶部栏操作按钮整体右对齐，置顶按钮改为 flex 流内静态定位 ([9db04bb](https://github.com/ocsjs/ocs-desktop/commit/9db04bb84c979693bbe7efdb7e1969b2d5499d1e))
* **web:** 使用现代暗色主题重新设计书签页面 ([e083b99](https://github.com/ocsjs/ocs-desktop/commit/e083b99a612bf4b12e711e0320da8ace01567159))
* 主题颜色选择、自定义导航页开关与设置页体验优化 ([152873b](https://github.com/ocsjs/ocs-desktop/commit/152873b9336d4b792cc52ef2d4096855f88fc8de))
* 侧边栏固定为仅图标模式，菜单文字迁移至 tooltip ([071f049](https://github.com/ocsjs/ocs-desktop/commit/071f0491834091ee7fada32fa84a2dff6d33baab))
* 安装包移除内置浏览器改为首启按需下载，体积由260MB+精简至87MB ([98e0b5b](https://github.com/ocsjs/ocs-desktop/commit/98e0b5bf9d6cd2213b7eb028b1acdeaa1d303b27))
* 导航页全面优化与标签页自定义设置 ([c33813c](https://github.com/ocsjs/ocs-desktop/commit/c33813ce428d1ed2b1e679b0d9618f75105e24fa))
* 将截图预览重构为实时渲染推流 ([8b665df](https://github.com/ocsjs/ocs-desktop/commit/8b665df8c03f1b80111195006f9ab49566399353))
* 常量提取与开发者设置系统，更新流程多处修复 ([06a96f0](https://github.com/ocsjs/ocs-desktop/commit/06a96f09133903d7669dc92f80cee401b4e35ae0))
* 开发者设置新增 OCS/EasyUs 脚本地址自定义 ([7902b29](https://github.com/ocsjs/ocs-desktop/commit/7902b29a41d508ffd2acc0669ee31be9ddbaa8c1))
* 数据加密切换为信封加密，导出支持密码加密 ([3f61257](https://github.com/ocsjs/ocs-desktop/commit/3f612576793bdefcb62492efe08c7c940551a882))
* 新增中国大学MOOC(icourse163)自动登录脚本，支持手机号/邮箱登录与网易易盾滑块验证码 ([bd6479a](https://github.com/ocsjs/ocs-desktop/commit/bd6479a2bf4ef2df82536e4aafdb7efc13c92039))
* 新增全局Banner通知显示 ([9e0859f](https://github.com/ocsjs/ocs-desktop/commit/9e0859fa8eb69acd7ed221159a642377cfcb3253))
* 新增加密解密算法，并适配原方案。 ([4660b9e](https://github.com/ocsjs/ocs-desktop/commit/4660b9e7908e2a6b723256f14fcbc11d26379357))
* 新增后台运行功能、优化重置设置功能 ([98c188f](https://github.com/ocsjs/ocs-desktop/commit/98c188f4a8f5bd8c8be3bfadd670cc79d41e1ffc))
* 新增简洁界面首页的新手引导教程 ([039fa5a](https://github.com/ocsjs/ocs-desktop/commit/039fa5a4e3b0a9a05ed67051070d67bb253d9adb))
* 新增脚本使用meta.js更新检测功能，如果版本不需要更新则直接跳过 ([4ca3147](https://github.com/ocsjs/ocs-desktop/commit/4ca3147607631733546e4cab66195f9c3d7f433e))
* 新增跨平台本地环境一键构建脚本 ([e44ec94](https://github.com/ocsjs/ocs-desktop/commit/e44ec94433d82e44fe82b97edfdb12ac62069cad))
* 新增鼠标拖拽排序以及移入移出文件夹功能 ([cdcd0e5](https://github.com/ocsjs/ocs-desktop/commit/cdcd0e5d061eb4cef3941f1f0ae9ee2f9f91fe8d))
* 新建浏览器按钮改为下拉按钮，新增新建空浏览器与新建文件夹入口 ([01692ff](https://github.com/ocsjs/ocs-desktop/commit/01692ff977f8f10a581b7959dd782c76be402a9e))
* 新建浏览器移除命名步骤，使用命名算法自动生成默认名 ([d861906](https://github.com/ocsjs/ocs-desktop/commit/d8619062c066ba5958df98df3c9d5ddc595c8c35))
* 浏览器备注为空时回退为自动化程序信息展示（敏感信息掩码），并修复备注区域溢出界面的问题 ([f7ffb83](https://github.com/ocsjs/ocs-desktop/commit/f7ffb832ca4fa2e368caf27a57c2abbf21b56582))
* 浏览器监控改为Playwright定时截图、扩展加载优化及UI调整 ([f53f553](https://github.com/ocsjs/ocs-desktop/commit/f53f5539e819ba6acaf69ee9686f7126486bc6e7))
* 添加新 API StatusBar 可为当前状态操作提供状态栏显示 ([eddbec0](https://github.com/ocsjs/ocs-desktop/commit/eddbec03b14da2b7aa9568b81fd41e62f3b028f7))
* 添加简洁模式 ([029a961](https://github.com/ocsjs/ocs-desktop/commit/029a961f55e64509d2da5a756d3e3db8525a1cb9))
* 状态栏移至右下角浮层显示并升级样式 ([1817626](https://github.com/ocsjs/ocs-desktop/commit/18176263c9d99e4387e7459330bbe8c377d55abb))
* 环境修复复用多源下载安装内置浏览器，替代整包下载 ([1bb1edf](https://github.com/ocsjs/ocs-desktop/commit/1bb1edf9736020d68146aaa020ce3afaebc12307))
* 登录脚本加"自动"命名、智慧树滑块改闭环伺服并修复小屏视口下元素不可见 ([e546a02](https://github.com/ocsjs/ocs-desktop/commit/e546a02467e60ea24054e3978ef267527f710baf))
* 简洁模式新增平铺布局与「仅显示运行中」开关 ([240d9cd](https://github.com/ocsjs/ocs-desktop/commit/240d9cd6e33b93257fe81ccace3209ace7cd6a7e))
* 简洁模式浏览器关闭后保留最后一帧预览图覆盖卡片，支持一键关闭恢复正常显示 ([7110404](https://github.com/ocsjs/ocs-desktop/commit/71104043699240471c4a52d07dcc0d12fafeaf5b))
* 自动化脚本增强(icve/zhs/zjy/icourse)、OCR超时保护与用户脚本安装优化 ([eec6509](https://github.com/ocsjs/ocs-desktop/commit/eec6509946df64d007cf80682017c84bb87a1b5a))
* 自动更新迁移至 electron-updater 并重构发布流水线 ([b2ffe26](https://github.com/ocsjs/ocs-desktop/commit/b2ffe26141673e25e70ebe73cefb61c695cc740e))
* 设置页改为子布局（左侧子菜单 + 右侧内容），子界面懒加载 ([46a96db](https://github.com/ocsjs/ocs-desktop/commit/46a96dbdb14922518df0f1f2ed736bab71c02d7c))
* 项目更新与 CI 工作流添加 ([b21a67a](https://github.com/ocsjs/ocs-desktop/commit/b21a67af520eae938d91f6bc98dfe57ecee6e4f8))
* 预览卡片新增切换页面功能 ([ae30902](https://github.com/ocsjs/ocs-desktop/commit/ae309024436419d8ffa220562c36d35ec75d86f5))
* 预览帧按卡片显示尺寸请求，大图预览按需 2K 高清 ([9e2bcc7](https://github.com/ocsjs/ocs-desktop/commit/9e2bcc7cac8d61c2dc2f12c52b9365532fbbc506))
* 预览画质新增超清（2K）与原画（4K）档位 ([e9773fe](https://github.com/ocsjs/ocs-desktop/commit/e9773fe7b0348211babffb1a2bb71b698959d11f))


### 🐛 Bug Fixes

* **app:** 修复本地脚本安装死循环及开发环境内置浏览器不可用 ([c4fd159](https://github.com/ocsjs/ocs-desktop/commit/c4fd1594f1b73dcff7d0f7dc40587d93dffc0ad9))
* **app:** 修复本地脚本安装死循环及开发环境内置浏览器不可用 ([fd2e0da](https://github.com/ocsjs/ocs-desktop/commit/fd2e0da6a508e5e01855c668be2e66b202ce1e6e))
* **app:** 移除 requestedExecutionLevel 提权配置并加固目录权限与多平台适配 ([9746a95](https://github.com/ocsjs/ocs-desktop/commit/9746a95224df7185c576ccd207629692a1d5637c))
* **ci:** 添加 issues 和 pull-requests 写权限修复 label 移除错误 ([796621e](https://github.com/ocsjs/ocs-desktop/commit/796621e1b3b33440f5dd9eb09d2a1df42dc3207b))
* dev 模式初始化内置浏览器后不再重启，修复白屏僵尸窗口 ([1ab8313](https://github.com/ocsjs/ocs-desktop/commit/1ab8313355a56590cf766460b700a691d799f3e8))
* **linux:** 修复 AppImage 首次初始化重启与浏览器检测链路 ([4634090](https://github.com/ocsjs/ocs-desktop/commit/4634090e5ce5b530886afa26e115ae1af878c6d7))
* **linux:** 修复 no-sandbox 导致的 DevTools 崩溃与应用闪退 ([fa68acf](https://github.com/ocsjs/ocs-desktop/commit/fa68acfae78abcbef0ea19af270c3b1bb7790be7))
* web 包补充 electron 依赖声明，环境脚本增加二进制实体校验与启动冒烟测试 ([e2b7567](https://github.com/ocsjs/ocs-desktop/commit/e2b75671af32a1b8940783f01f42a26242078aee))
* **web:** 使用实时easy-us库，同步最新版本 ([2d122a8](https://github.com/ocsjs/ocs-desktop/commit/2d122a8c4193f2ba8259678d622edd88e7f75976))
* **web:** 修复 Mac 系统 favicon 图标显示问题 ([adee497](https://github.com/ocsjs/ocs-desktop/commit/adee49783dfd518507a48eb866ce2b5af8be6d0a))
* **web:** 修复 notify 错误通知中 HTML 被解析为真实元素的问题 ([0ccad69](https://github.com/ocsjs/ocs-desktop/commit/0ccad6930b99fc77fda632d7a5afa20ca1d79614))
* **web:** 修复书签页面安装后无法访问的问题 ([291938f](https://github.com/ocsjs/ocs-desktop/commit/291938f50d94ac4077f44e0db6636fa9031c8c1c))
* **web:** 移除初始化浏览器启动测试 ([da36a8d](https://github.com/ocsjs/ocs-desktop/commit/da36a8d3cee8f1904d207802ca2946b714998582))
* worker 子进程加载 common 主入口不再依赖 electron ([58c45f8](https://github.com/ocsjs/ocs-desktop/commit/58c45f877c5dbad6650dd891e451ecfdb2883125))
* worker 孤儿进程自我回收，并为 Process.logs 增加 500 条上限 ([8b04c87](https://github.com/ocsjs/ocs-desktop/commit/8b04c878cfcf14258547b3ddf6376807d05a47e6))
* 优化remote模块参数序列化问题 ([9546f88](https://github.com/ocsjs/ocs-desktop/commit/9546f8887715e2d12635548c780e36f43ceaa775))
* 优化自动化程序选择弹窗、将按钮粘底防止高度过小无法看到 ([f1972b8](https://github.com/ocsjs/ocs-desktop/commit/f1972b8d45a6c03c1e1234a531fdf9145053c727))
* 修复OCS配置界面无法隐藏面板以及缓存问题 ([4ce6784](https://github.com/ocsjs/ocs-desktop/commit/4ce6784ba34a6d92ba3a79b4c0c1e7efa900fb44))
* 修复中国大学MOOC自动登录等待过久与Frame was detached报错 ([84b86dc](https://github.com/ocsjs/ocs-desktop/commit/84b86dc52abdfa9d4fca7086d1c4f2f710098195))
* 修复修改预览参数后关闭/重启浏览器永久转圈卡死 ([aa22826](https://github.com/ocsjs/ocs-desktop/commit/aa2282613361ee6a48dae2c311cbfc4ff4fb9835))
* 修复加密竞态导致 render 重复加密、装箱 String 破坏响应式致界面点击无反应 ([85c9183](https://github.com/ocsjs/ocs-desktop/commit/85c9183af01da6dd379f59da3ef619b5fa589597))
* 修复导航界面无法显示网站图标的问题 ([1bdd2d7](https://github.com/ocsjs/ocs-desktop/commit/1bdd2d7e4d3838192c5c8bb3f8de6ce6a01839d3))
* 修复导航界面无法看到备注的BUG ([72bdf3b](https://github.com/ocsjs/ocs-desktop/commit/72bdf3b40ab725e17d7770a619ef61d8bd43505e))
* 修复开发环境下内容浏览器无法初始化的问题 ([04427aa](https://github.com/ocsjs/ocs-desktop/commit/04427aa1e5a8c14184bdfb3389744041decedd79))
* 修复托盘/窗口图标跨平台显示问题 ([258a352](https://github.com/ocsjs/ocs-desktop/commit/258a3522f92d26d2673c4fe38c78c4c7f243028f))
* 修复批量创建弹窗空 label 输入框与空名浏览器问题，并优化输入校验与批量填充 ([d5a2d8e](https://github.com/ocsjs/ocs-desktop/commit/d5a2d8ee7dfba01da71d0c0eb090ff9754e5b6da))
* 修复批量创建浏览器出现多余配置的问题 ([2c7a54c](https://github.com/ocsjs/ocs-desktop/commit/2c7a54cee21b41a9893119b409d1bcf15697b8b1))
* 修复拓展加载解析其他文件夹的问题 ([d58a2e0](https://github.com/ocsjs/ocs-desktop/commit/d58a2e01c96feb4fa3bc5aeb4aada4b61c7b96bf))
* 修复拖拽移动浏览器后数据错误BUG ([c3df609](https://github.com/ocsjs/ocs-desktop/commit/c3df609780655b001a3d8e2095b0aea9c9101dfd))
* 修复本地开发时自动启动网页调试的BUG ([af9e21b](https://github.com/ocsjs/ocs-desktop/commit/af9e21b55ad120f9dda9fb0802f0f3ce5e6e53be))
* 修复点击启动按钮会触发编辑的BUG ([2544236](https://github.com/ocsjs/ocs-desktop/commit/2544236379d12795d992e567f1dc8cf127d2cbdb))
* 修复用户直接关闭浏览器窗口后卡片仍显示置顶图标的BUG，运行状态统一以processes数组权威判定 ([f47f788](https://github.com/ocsjs/ocs-desktop/commit/f47f7883070a651babc9ec97881f51ffc9c9464c))
* 修复监控和开发脚本相关问题 ([3e344e9](https://github.com/ocsjs/ocs-desktop/commit/3e344e985b6b01fb122ea8ee62be34c33a6779b3))
* 修复简洁、专业布局设置无法持久化的问题 ([173360f](https://github.com/ocsjs/ocs-desktop/commit/173360fcd2c7cf952cc48e73a6a3799b6db3dac6))
* 修复脚本meta.js更新检查功能，在指定版本时无法正确处理的问题 ([8186db7](https://github.com/ocsjs/ocs-desktop/commit/8186db7d098f00c1f942697bfc1d6bed7f0ce6fb))
* 修复自动化浏览器文件下载问题，下载转发至系统默认浏览器 ([44a5edd](https://github.com/ocsjs/ocs-desktop/commit/44a5edd5ff4cb657ce1c843190f24f3cf0e3b746))
* 修复自动化程序配置含 null 时卡片列表渲染崩溃导致页面空白 ([d08de54](https://github.com/ocsjs/ocs-desktop/commit/d08de5478219ac841cd21cd24dcd020df275f596))
* 修复自定义导航页导致的脚本安装超时问题 ([9d95d07](https://github.com/ocsjs/ocs-desktop/commit/9d95d07ee954a6e74dd6b593f8aba7caa9fe18e4))
* 修复软件无限关闭的BUG ([0fef8b8](https://github.com/ocsjs/ocs-desktop/commit/0fef8b8b2e344e5b15c59c2834cc93eab074fc53))
* 修复部分脚本作者头像无法显示的BUG ([9044a5c](https://github.com/ocsjs/ocs-desktop/commit/9044a5ca8e3befb70307d60e05eefc00552125a2))
* 分离环境检测功能、新增 AppInBrowser.vue 组件、修复浏览器中书签界面显示软件提示弹窗以及自动切换简洁模式的BUG ([7a86a66](https://github.com/ocsjs/ocs-desktop/commit/7a86a66b8b69ff1740156793509951ea790e3e5b))
* 初始化弹窗资源加载增加超时与失败重试，避免首次打开卡在加载中 ([bc76c4d](https://github.com/ocsjs/ocs-desktop/commit/bc76c4d54d8b8bdb2726308dcf1e5517998f78db))
* 开发模式下本地服务代理渲染页面到 vite dev server ([5f6ede1](https://github.com/ocsjs/ocs-desktop/commit/5f6ede1f9291b42097a9815be73774ea4b17fc9b))
* 恢复 arco 组件模板类型联想，vue-tsc 覆盖 vue 文件检查 ([c6f6732](https://github.com/ocsjs/ocs-desktop/commit/c6f67325ed6935e7b6616f3f137f2f9254959f41))
* 更新 pnpm-lock.yaml 以包含 highlight.js 依赖 ([5ee825d](https://github.com/ocsjs/ocs-desktop/commit/5ee825d0f67614cc64a8c6fdaa94f141aa057f9f))
* 本地服务安全加固（P0 暴露面治理） ([b73eda4](https://github.com/ocsjs/ocs-desktop/commit/b73eda4b97849cb86ed0e71e7d377ee0dcd0c899))
* 浏览器预览推流改为等待页面加载完成后截图作为首帧再推流，取消首帧看门狗与自动重试 ([554cf09](https://github.com/ocsjs/ocs-desktop/commit/554cf096158c564fe8d4c8bd5c336bf70e8db547))
* 环境脚本 Electron 校验改为 workspace 全局查找并自动补下载 ([0268111](https://github.com/ocsjs/ocs-desktop/commit/0268111ed02e45497aff58fd8adf4ba86a507356))
* 脚本动作通道请求挂起修复与动作白名单（F-1/F-2/F-3/W-1） ([2f0df2c](https://github.com/ocsjs/ocs-desktop/commit/2f0df2c568754d134214ebf69a644870a1df453c))
* 脚本管理器扩展检测改为按扩展 ID 精确匹配 ([0d7a688](https://github.com/ocsjs/ocs-desktop/commit/0d7a688030ecd2c64453cd5fbae7d0d87e725316))
* 脚本预下载改用 Chromium 网络栈并暴露真实错误，浏览器启动失败状态不再卡死 ([158130e](https://github.com/ocsjs/ocs-desktop/commit/158130e66dd980f4015f245aa99e3da06cee1a2d))
* 适配 electron 42 新安装机制，修复环境自动化流程 ([03ac789](https://github.com/ocsjs/ocs-desktop/commit/03ac7897b8fc99c6460b3254193ebe692599decc))


### ⚡ Performance

* launched 事件与脚本安装/自动化登录解耦，浏览器就绪即可用 ([9dcd628](https://github.com/ocsjs/ocs-desktop/commit/9dcd628f3a0b8667caf0a4b06d6424abee0f1280))
* 代码优化、增加加密测试文件 ([3a5a5b2](https://github.com/ocsjs/ocs-desktop/commit/3a5a5b2ed54662cc64baed012eda9a932dea4734))
* 优化OCS同步配置交互逻辑，优化用户脚本列表样式 ([07f2837](https://github.com/ocsjs/ocs-desktop/commit/07f28370dd656689cd000c004145f8374ffd4aad))
* 优化OCS弹窗配置里的样式，懒加载配置信息 ([e7c60d6](https://github.com/ocsjs/ocs-desktop/commit/e7c60d6d8fdc0b856ca62dcc5aab1a578c4bf464))
* 优化OCS弹窗配置里的样式，添加配置使用说明 ([594a582](https://github.com/ocsjs/ocs-desktop/commit/594a5825119ad09bdb3f4b8105c855dba3673a96))
* 优化PR工作流、添加 separate-pull-requests 参数 ([4f6c730](https://github.com/ocsjs/ocs-desktop/commit/4f6c730a61ff0bcf77ac9c7a1efff95ef5e2bc58))
* 优化双模式下的环境检测功能 ([6e83254](https://github.com/ocsjs/ocs-desktop/commit/6e832545e3fa2a6ebb70a44b5c6c1479bed76c0a))
* 优化夜间模式适配、新增主题样式切换，可自动跟随系统 ([68a137e](https://github.com/ocsjs/ocs-desktop/commit/68a137e136bc66934f568e02b81a8b17c0aacf9d))
* 优化应用中心设置、转移到软件设置中并优化安装交互流程 ([ac7f644](https://github.com/ocsjs/ocs-desktop/commit/ac7f6440f57b666180be8c4942e13eef8135fc3e))
* 优化新建浏览器和文件夹名字重复的问题，额外新增序号 ([eedf2ab](https://github.com/ocsjs/ocs-desktop/commit/eedf2ab081cc3e86b1b6173e0ca8c9afa33c11cd))
* 优化浏览器环境异常检测样式 ([e6c392b](https://github.com/ocsjs/ocs-desktop/commit/e6c392b68839148af1a4513df6c90645b3dd9345))
* 优化滑动框样式 ([8f03be8](https://github.com/ocsjs/ocs-desktop/commit/8f03be8aff06159e30bf56e05df1e6f38e95920a))
* 优化滚动条样式 ([f74a327](https://github.com/ocsjs/ocs-desktop/commit/f74a327fc59e1ca0c25bd58cbadfde131542ee6d))
* 优化状态栏API，添加多种不同类型 ([7c80f27](https://github.com/ocsjs/ocs-desktop/commit/7c80f27b495f87babcf00ea540d3b94c76377eee))
* 优化用户脚本和浏览器的使用提示 ([dda0a42](https://github.com/ocsjs/ocs-desktop/commit/dda0a42ef7412381b1cf85ffc9dc1b223fe32cb2))
* 优化界面显示，添加动画，优化操作添加更多下拉菜单选项 ([63abfcc](https://github.com/ocsjs/ocs-desktop/commit/63abfcc67775ddd27f53d753973f2ab13cbc6a54))
* 优化简洁模式Tab栏夜间模式显示、修复简洁模式点击启动会触发编辑功能的问题 ([44687a2](https://github.com/ocsjs/ocs-desktop/commit/44687a25e8c58b2ee884644eed8266c379c9470b))
* 优化自动化程序选择窗口 ([836be61](https://github.com/ocsjs/ocs-desktop/commit/836be61ff8bfbbc1eaf8aa8117bcb6ce9759e39e))
* 优化自动程序选择器，优化样式 ([2d2f07f](https://github.com/ocsjs/ocs-desktop/commit/2d2f07f66aba70fb5472b6b296c802b544ac3f38))
* 优化设置界面文案 ([f28d3e6](https://github.com/ocsjs/ocs-desktop/commit/f28d3e65a9b05a5ac5b6b5a70b9a1728256d859b))
* 优化软件启动初始化步骤将跳过按钮移至底部 ([fbb84fc](https://github.com/ocsjs/ocs-desktop/commit/fbb84fc6974e6cd9286fbbbfe2d4d3dac766df22))
* 使用HTML弹窗显示浏览器初始化过程，替代系统原版弹窗。 ([b3020c9](https://github.com/ocsjs/ocs-desktop/commit/b3020c9f3dc77f330ec8b2312e2a5780f4008845))
* 修复项目类型报错 ([9739ddb](https://github.com/ocsjs/ocs-desktop/commit/9739ddb190f722945a9b9b54ddd968d83543eb8f))
* 修改浏览器基础信息获取方式，新增接口获取方法 ([8065f47](https://github.com/ocsjs/ocs-desktop/commit/8065f47f8b7aba705e42fec1fb6353e0b3c9f049))
* 修改状态栏位置到 Ttile 顶部栏 ([1baf40e](https://github.com/ocsjs/ocs-desktop/commit/1baf40e5a0565ed3c8078f1f1f187c8602eb044e))
* 分离环境检测、优化列表选择器、简洁模式设置可查看路径 ([b00fba3](https://github.com/ocsjs/ocs-desktop/commit/b00fba3c5c86829d4cbee515532a60c5d2b6d647))
* 创建浏览器时自动弹出命名步骤和自动程序设置步骤 ([8cd59a7](https://github.com/ocsjs/ocs-desktop/commit/8cd59a75114e9ecf478d7e9f92b2179b1a3f0581))
* 删除长宽比设置功能 ([9ce83b0](https://github.com/ocsjs/ocs-desktop/commit/9ce83b064fd3020a67853c736b21b352254a2a91))
* 后台运行默认关闭、当有浏览器正在运行时关闭则会自动询问是否后台运行 ([7bfe99d](https://github.com/ocsjs/ocs-desktop/commit/7bfe99d2774e33264a622109a65ef602f9190896))
* 启动预检并行化与全链路网络超时补齐 ([81b3626](https://github.com/ocsjs/ocs-desktop/commit/81b36262ab74a146fc035b9e19ddf5ea99a34f80))
* 图标服务磁盘缓存与多源竞速，导航页首屏并行加载 ([9928731](https://github.com/ocsjs/ocs-desktop/commit/9928731ecb45794bb1796ff8b8333fa194c5bb87))
* 增加圆角、阴影、背景颜色、优化各种组件样式 ([3d9a4ed](https://github.com/ocsjs/ocs-desktop/commit/3d9a4edb9ef26d822472d9f8b2bdfd71ad42f2b7))
* 增加本地图标接口的缓存功能 ([ce360d4](https://github.com/ocsjs/ocs-desktop/commit/ce360d4d68ab6ccb158c2a524a6708129aa5c890))
* 增加自动化程序的输入类型、属性等 ([1b03a8a](https://github.com/ocsjs/ocs-desktop/commit/1b03a8a63c752c9e40bf3adbfc38c0260a3ba1cf))
* 增加软件窗口右上角置顶按钮 ([d8fc49d](https://github.com/ocsjs/ocs-desktop/commit/d8fc49da432a288b009b106732ff02111c6cce08))
* 将OCS配置按钮修改成配置界面，直接显示配置修改。 ([4bc5ace](https://github.com/ocsjs/ocs-desktop/commit/4bc5ace7a9270f69b7b3c4e86bc4da943a480b14))
* 将专业布局模式的侧边栏激活样式对齐主题颜色 ([2e0418b](https://github.com/ocsjs/ocs-desktop/commit/2e0418bc51baefb0d6e805970a7f8bed6654533e))
* 将专业模式/简洁模式切换按钮转移到设置界面 ([5fe3cbd](https://github.com/ocsjs/ocs-desktop/commit/5fe3cbd1937c71fad829562c46da42e92ad1b3cf))
* 将操作和列表区域区分开 ([f735f5f](https://github.com/ocsjs/ocs-desktop/commit/f735f5f285900e9a09113a8dc8eb3654623d611a))
* 将脚本搜索功能集成在按钮上，不再使用Tab栏展示，并且添加脚本列表分页功能 ([ca001ae](https://github.com/ocsjs/ocs-desktop/commit/ca001aecfd7ed5652834d2625fde18d4e094fdda))
* 将自动化脚本文案更改：自动化程序，防止歧义 ([f6269e8](https://github.com/ocsjs/ocs-desktop/commit/f6269e897380e613f8e614f449b02c4c0207236b))
* 当路径栏隐藏时，显示信息统计栏包括浏览器总数，标签总数，脚本总数等等 ([d73bf14](https://github.com/ocsjs/ocs-desktop/commit/d73bf14ba415cad7c3483376825987b1a35b05d2))
* 批量创建弹窗底部操作区迁移至 footer 插槽 ([2189473](https://github.com/ocsjs/ocs-desktop/commit/21894732a2e704fa75418e2a6262f3375e2e9d53))
* 新增 markdown 代码高亮显示功能 ([0bb7782](https://github.com/ocsjs/ocs-desktop/commit/0bb77826c3f9456cb278a5d1954acc13e9f4c509))
* 新增低版本配置文件自动备份的功能 ([6a6c1c7](https://github.com/ocsjs/ocs-desktop/commit/6a6c1c7611b63332ce2050ea3508e2da4cd3e051))
* 新增使用提示Alert关闭功能、新增简洁模式Tab栏置顶功能 ([6dfd16f](https://github.com/ocsjs/ocs-desktop/commit/6dfd16f2860babd8f010140bb99af03143d03b25))
* 新增软件欢迎和简介的弹窗 ([ea66a20](https://github.com/ocsjs/ocs-desktop/commit/ea66a20ae742586cd6d982ff6d3ceeeff541f9cb))
* 新增软件设置到简洁模式中、并且优化样式和代码 ([1bccbc0](https://github.com/ocsjs/ocs-desktop/commit/1bccbc02a428bfb1faa0b8b29df86619d851eb2c))
* 新增项目 SKILL ([dcffc5c](https://github.com/ocsjs/ocs-desktop/commit/dcffc5c611aa8fee6420e2623ceb08eb11c53133))
* 浏览器操作抽屉改成弹窗界面，并且优化样式主次分明 ([fb4305c](https://github.com/ocsjs/ocs-desktop/commit/fb4305cc2f65c2086bdb3650e0f5ef0889fa8230))
* 添加右键菜单的操作图标 ([dede775](https://github.com/ocsjs/ocs-desktop/commit/dede775f32295af0716b3b28addef793c9a3bce9))
* 添加简洁模式下的多列布局设置功能 ([d6eda9d](https://github.com/ocsjs/ocs-desktop/commit/d6eda9de68e9623a43fd1ab4085a6ab7a4e0f75f))
* 添加简洁模式浏览器全屏预览功能 ([b25f9f2](https://github.com/ocsjs/ocs-desktop/commit/b25f9f285cc38020093742134b1a018adc15b329))
* 添加简洁模式的右键菜单提示 ([c3e7c1e](https://github.com/ocsjs/ocs-desktop/commit/c3e7c1e96ba6481625b8fee42f817744e034329d))
* 添加网络脚本弹窗中现实官方脚本列表的功能 ([5119a33](https://github.com/ocsjs/ocs-desktop/commit/5119a330ed1eb59e4f3658ad5f5dca767398bdc4))
* 添加脚本信息间隔检测、防止频繁检测 ([9b46fd9](https://github.com/ocsjs/ocs-desktop/commit/9b46fd9efd075637051aa3a0c3d54f78af9ebc89))
* 添加自动化程序的网站图标显示 ([add17dd](https://github.com/ocsjs/ocs-desktop/commit/add17dd965b90ffdd9d4d944e6a66b1bcc174a44))
* 添加鼠标右键选中浏览器特殊样式 ([b6b6172](https://github.com/ocsjs/ocs-desktop/commit/b6b6172029cc7d9a677f44a2081ad6b43b8c3192))
* 给批量操作选项添加特定图标 ([5faf5d0](https://github.com/ocsjs/ocs-desktop/commit/5faf5d0ee0f071fb1c6bf88d42cdd8755ae5b69b))
* 自动化登录并行收敛与弱网自适应模式 ([13cdba5](https://github.com/ocsjs/ocs-desktop/commit/13cdba5a6832008c794e9eac66d8a02e00c4d476))
* 自动化程序新增网页链接自动识别补全 https 前缀与输入格式检测警告 ([ce2ebf1](https://github.com/ocsjs/ocs-desktop/commit/ce2ebf14ca84139a86294694c3f893b589d5b87a))
* 重构监控功能、移除旧版的监控模式、新增浏览器截图预览功能 ([9408a92](https://github.com/ocsjs/ocs-desktop/commit/9408a924f4196b32201fe9cae950a804285dcbde))


### 📝 Documentation

* 更新 README 以反映当前开发工作流 ([84072cb](https://github.com/ocsjs/ocs-desktop/commit/84072cb09026690ebdce9fe6aeccaab92473b7ff))


### ♻️ Refactoring

* **ci:** 分离 Release PR 创建和 Release 发布流程 ([c78fc6b](https://github.com/ocsjs/ocs-desktop/commit/c78fc6b3cb93574c8c35326f0bdb6626b2b8b82b))
* 修复 chrome://newtab 启动下步骤提示破坏导航页，并抽离启动流程函数 ([6edb0e8](https://github.com/ocsjs/ocs-desktop/commit/6edb0e87985e5ca9735c4e7ccec3c54bd67bf1e4))
* 修改 lang 函数为 t ([bb69e2c](https://github.com/ocsjs/ocs-desktop/commit/bb69e2cd4fbcc7a54a1d41893af9fd627f0d349d))
* 删除 remote 0 调用死能力（P2-B' 轻量加固） ([a889ddd](https://github.com/ocsjs/ocs-desktop/commit/a889ddd04fac7835437259f1e643092e8d29546e))
* 快捷导航页改为启动时直接导航，移除 newtab 覆盖扩展机制 ([ffec477](https://github.com/ocsjs/ocs-desktop/commit/ffec47708e5c17beead81473df73a9e58424a764))
* 抽取BrowserPreview组件复用浏览器预览封面与大图弹窗，对齐专业/简洁两种模式推流显示效果 ([d9ecff4](https://github.com/ocsjs/ocs-desktop/commit/d9ecff4012f41c21dcb455925a0a9e8eb59676d6))
* 简洁/专业模式整合为统一界面，移除独立简洁页与监控列表 ([c7fdcec](https://github.com/ocsjs/ocs-desktop/commit/c7fdceccaa0944c8d76cd3946442b427edc9004f))
* 跨进程类型下沉 common，解除 web→app 反向依赖 ([1b3f742](https://github.com/ocsjs/ocs-desktop/commit/1b3f74266dac873fc2c025bd792d26297cc7c60a))
* 重构项目架构 ([0db2ae6](https://github.com/ocsjs/ocs-desktop/commit/0db2ae6481f362fa6c799fa08c2767e7aa9ae7f1))

## [2.12.0](https://github.com/ocsjs/ocs-desktop/compare/v2.11.1...v2.12.0) (2026-06-17)


### ✨ Features

* 新增鼠标拖拽排序以及移入移出文件夹功能 ([cdcd0e5](https://github.com/ocsjs/ocs-desktop/commit/cdcd0e5d061eb4cef3941f1f0ae9ee2f9f91fe8d))
* 添加新 API StatusBar 可为当前状态操作提供状态栏显示 ([eddbec0](https://github.com/ocsjs/ocs-desktop/commit/eddbec03b14da2b7aa9568b81fd41e62f3b028f7))


### 🐛 Bug Fixes

* 修复导航界面无法看到备注的BUG ([72bdf3b](https://github.com/ocsjs/ocs-desktop/commit/72bdf3b40ab725e17d7770a619ef61d8bd43505e))
* 修复拖拽移动浏览器后数据错误BUG ([c3df609](https://github.com/ocsjs/ocs-desktop/commit/c3df609780655b001a3d8e2095b0aea9c9101dfd))
* 修复本地开发时自动启动网页调试的BUG ([af9e21b](https://github.com/ocsjs/ocs-desktop/commit/af9e21b55ad120f9dda9fb0802f0f3ce5e6e53be))
* 修复点击启动按钮会触发编辑的BUG ([2544236](https://github.com/ocsjs/ocs-desktop/commit/2544236379d12795d992e567f1dc8cf127d2cbdb))


### ⚡ Performance

* 优化OCS弹窗配置里的样式，懒加载配置信息 ([e7c60d6](https://github.com/ocsjs/ocs-desktop/commit/e7c60d6d8fdc0b856ca62dcc5aab1a578c4bf464))
* 优化OCS弹窗配置里的样式，添加配置使用说明 ([594a582](https://github.com/ocsjs/ocs-desktop/commit/594a5825119ad09bdb3f4b8105c855dba3673a96))
* 优化新建浏览器和文件夹名字重复的问题，额外新增序号 ([eedf2ab](https://github.com/ocsjs/ocs-desktop/commit/eedf2ab081cc3e86b1b6173e0ca8c9afa33c11cd))
* 优化浏览器环境异常检测样式 ([e6c392b](https://github.com/ocsjs/ocs-desktop/commit/e6c392b68839148af1a4513df6c90645b3dd9345))
* 优化状态栏API，添加多种不同类型 ([7c80f27](https://github.com/ocsjs/ocs-desktop/commit/7c80f27b495f87babcf00ea540d3b94c76377eee))
* 优化界面显示，添加动画，优化操作添加更多下拉菜单选项 ([63abfcc](https://github.com/ocsjs/ocs-desktop/commit/63abfcc67775ddd27f53d753973f2ab13cbc6a54))
* 修改浏览器基础信息获取方式，新增接口获取方法 ([8065f47](https://github.com/ocsjs/ocs-desktop/commit/8065f47f8b7aba705e42fec1fb6353e0b3c9f049))
* 修改状态栏位置到 Ttile 顶部栏 ([1baf40e](https://github.com/ocsjs/ocs-desktop/commit/1baf40e5a0565ed3c8078f1f1f187c8602eb044e))
* 将操作和列表区域区分开 ([f735f5f](https://github.com/ocsjs/ocs-desktop/commit/f735f5f285900e9a09113a8dc8eb3654623d611a))
* 当路径栏隐藏时，显示信息统计栏包括浏览器总数，标签总数，脚本总数等等 ([d73bf14](https://github.com/ocsjs/ocs-desktop/commit/d73bf14ba415cad7c3483376825987b1a35b05d2))
* 添加右键菜单的操作图标 ([dede775](https://github.com/ocsjs/ocs-desktop/commit/dede775f32295af0716b3b28addef793c9a3bce9))
* 添加鼠标右键选中浏览器特殊样式 ([b6b6172](https://github.com/ocsjs/ocs-desktop/commit/b6b6172029cc7d9a677f44a2081ad6b43b8c3192))
* 给批量操作选项添加特定图标 ([5faf5d0](https://github.com/ocsjs/ocs-desktop/commit/5faf5d0ee0f071fb1c6bf88d42cdd8755ae5b69b))

## [2.11.1](https://github.com/ocsjs/ocs-desktop/compare/v2.11.0...v2.11.1) (2026-06-10)


### 🐛 Bug Fixes

* 修复导航界面无法显示网站图标的问题 ([1bdd2d7](https://github.com/ocsjs/ocs-desktop/commit/1bdd2d7e4d3838192c5c8bb3f8de6ce6a01839d3))

## [2.11.0](https://github.com/ocsjs/ocs-desktop/compare/v2.10.0...v2.11.0) (2026-06-10)


### ✨ Features

* **ci:** 添加 CI 和安全检查工作流 ([5321b94](https://github.com/ocsjs/ocs-desktop/commit/5321b94172a17cf742ee298e30082eef45f4453a))
* **web:** 使用现代暗色主题重新设计书签页面 ([e083b99](https://github.com/ocsjs/ocs-desktop/commit/e083b99a612bf4b12e711e0320da8ace01567159))
* 项目更新与 CI 工作流添加 ([b21a67a](https://github.com/ocsjs/ocs-desktop/commit/b21a67af520eae938d91f6bc98dfe57ecee6e4f8))


### 🐛 Bug Fixes

* **app:** 修复本地脚本安装死循环及开发环境内置浏览器不可用 ([c4fd159](https://github.com/ocsjs/ocs-desktop/commit/c4fd1594f1b73dcff7d0f7dc40587d93dffc0ad9))
* **app:** 修复本地脚本安装死循环及开发环境内置浏览器不可用 ([fd2e0da](https://github.com/ocsjs/ocs-desktop/commit/fd2e0da6a508e5e01855c668be2e66b202ce1e6e))
* **ci:** 添加 issues 和 pull-requests 写权限修复 label 移除错误 ([796621e](https://github.com/ocsjs/ocs-desktop/commit/796621e1b3b33440f5dd9eb09d2a1df42dc3207b))
* **web:** 使用实时easy-us库，同步最新版本 ([2d122a8](https://github.com/ocsjs/ocs-desktop/commit/2d122a8c4193f2ba8259678d622edd88e7f75976))
* **web:** 修复 Mac 系统 favicon 图标显示问题 ([adee497](https://github.com/ocsjs/ocs-desktop/commit/adee49783dfd518507a48eb866ce2b5af8be6d0a))
* **web:** 修复书签页面安装后无法访问的问题 ([291938f](https://github.com/ocsjs/ocs-desktop/commit/291938f50d94ac4077f44e0db6636fa9031c8c1c))
* **web:** 移除初始化浏览器启动测试 ([da36a8d](https://github.com/ocsjs/ocs-desktop/commit/da36a8d3cee8f1904d207802ca2946b714998582))
* 修复监控和开发脚本相关问题 ([3e344e9](https://github.com/ocsjs/ocs-desktop/commit/3e344e985b6b01fb122ea8ee62be34c33a6779b3))


### 📝 Documentation

* 更新 README 以反映当前开发工作流 ([84072cb](https://github.com/ocsjs/ocs-desktop/commit/84072cb09026690ebdce9fe6aeccaab92473b7ff))


### ♻️ Refactoring

* **ci:** 分离 Release PR 创建和 Release 发布流程 ([c78fc6b](https://github.com/ocsjs/ocs-desktop/commit/c78fc6b3cb93574c8c35326f0bdb6626b2b8b82b))
* 重构项目架构 ([0db2ae6](https://github.com/ocsjs/ocs-desktop/commit/0db2ae6481f362fa6c799fa08c2767e7aa9ae7f1))

## [2.10.0](https://github.com/ShyButHandsome/ocs-desktop/compare/v2.9.31...v2.10.0) (2026-03-02)


### ✨ Features

* **ci:** 添加 CI 和安全检查工作流 ([5321b94](https://github.com/ShyButHandsome/ocs-desktop/commit/5321b94172a17cf742ee298e30082eef45f4453a))
* **web:** 使用现代暗色主题重新设计书签页面 ([e083b99](https://github.com/ShyButHandsome/ocs-desktop/commit/e083b99a612bf4b12e711e0320da8ace01567159))
* 项目更新与 CI 工作流添加 ([b21a67a](https://github.com/ShyButHandsome/ocs-desktop/commit/b21a67af520eae938d91f6bc98dfe57ecee6e4f8))


### 🐛 Bug Fixes

* **ci:** 添加 issues 和 pull-requests 写权限修复 label 移除错误 ([796621e](https://github.com/ShyButHandsome/ocs-desktop/commit/796621e1b3b33440f5dd9eb09d2a1df42dc3207b))
* **web:** 修复 Mac 系统 favicon 图标显示问题 ([adee497](https://github.com/ShyButHandsome/ocs-desktop/commit/adee49783dfd518507a48eb866ce2b5af8be6d0a))
* **web:** 修复书签页面安装后无法访问的问题 ([291938f](https://github.com/ShyButHandsome/ocs-desktop/commit/291938f50d94ac4077f44e0db6636fa9031c8c1c))
* 修复监控和开发脚本相关问题 ([3e344e9](https://github.com/ShyButHandsome/ocs-desktop/commit/3e344e985b6b01fb122ea8ee62be34c33a6779b3))


### 📝 Documentation

* 更新 README 以反映当前开发工作流 ([84072cb](https://github.com/ShyButHandsome/ocs-desktop/commit/84072cb09026690ebdce9fe6aeccaab92473b7ff))


### ♻️ Refactoring

* **ci:** 分离 Release PR 创建和 Release 发布流程 ([c78fc6b](https://github.com/ShyButHandsome/ocs-desktop/commit/c78fc6b3cb93574c8c35326f0bdb6626b2b8b82b))
* 重构项目架构 ([0db2ae6](https://github.com/ShyButHandsome/ocs-desktop/commit/0db2ae6481f362fa6c799fa08c2767e7aa9ae7f1))

## [2.9.33](https://github.com/ocsjs/ocs-desktop/compare/2.9.31...2.9.33) (2026-05-10)


### Bug Fixes

* **web:** 使用实时easy-us库，同步最新版本 ([2d122a8](https://github.com/ocsjs/ocs-desktop/commit/2d122a8c4193f2ba8259678d622edd88e7f75976))
* **web:** 移除初始化浏览器启动测试 ([da36a8d](https://github.com/ocsjs/ocs-desktop/commit/da36a8d3cee8f1904d207802ca2946b714998582))



## [2.9.31](https://github.com/ocsjs/ocs-desktop/compare/2.9.30...2.9.31) (2025-11-18)



## [2.9.30](https://github.com/ocsjs/ocs-desktop/compare/2.9.28...2.9.30) (2025-11-16)



## [2.9.28](https://github.com/ocsjs/ocs-desktop/compare/2.9.27...2.9.28) (2025-10-25)



## [2.9.27](https://github.com/ocsjs/ocs-desktop/compare/2.9.26...2.9.27) (2025-10-25)



## [2.9.26](https://github.com/ocsjs/ocs-desktop/compare/2.9.25...2.9.26) (2025-10-24)


### Bug Fixes

* 修复git release txt 下载路径不正确的BUG ([f5fdbf2](https://github.com/ocsjs/ocs-desktop/commit/f5fdbf2fdd740eaa54f9e0247c3d478a82120a09))



## [2.9.25](https://github.com/ocsjs/ocs-desktop/compare/2.9.24...2.9.25) (2025-10-24)


### Bug Fixes

* 修复文件未上传到github release 的BUG ([b5f5ffe](https://github.com/ocsjs/ocs-desktop/commit/b5f5ffeb762ed6e74bb9338c6fcfd714e269891b))



## [2.9.24](https://github.com/ocsjs/ocs-desktop/compare/2.9.23...2.9.24) (2025-10-24)



## [2.9.23](https://github.com/ocsjs/ocs-desktop/compare/2.9.22...2.9.23) (2025-10-24)



## [2.9.22](https://github.com/ocsjs/ocs-desktop/compare/2.9.21...2.9.22) (2025-10-24)



## [2.9.21](https://github.com/ocsjs/ocs-desktop/compare/2.9.20...2.9.21) (2025-10-24)



## [2.9.20](https://github.com/ocsjs/ocs-desktop/compare/2.9.19...2.9.20) (2025-10-24)



## [2.9.19](https://github.com/ocsjs/ocs-desktop/compare/2.9.18...2.9.19) (2025-10-24)



## [2.9.18](https://github.com/ocsjs/ocs-desktop/compare/2.9.10...2.9.18) (2025-10-23)


### Bug Fixes

* 尝试修复监控无法使用的BUG ([731c9f3](https://github.com/ocsjs/ocs-desktop/commit/731c9f39b87b16ace5ddd68b379a6dce2b8bdcca))
* 修复软件关闭前数据无法正常保存的BUG ([fdcca3c](https://github.com/ocsjs/ocs-desktop/commit/fdcca3c3d3d87742900ab733a10630d252be2bfd))
* 修复OCS配置开关数据不同步的BUG ([b22cb83](https://github.com/ocsjs/ocs-desktop/commit/b22cb83d0eda8ce560a2017fc0c789d6cc5e1834))
* 修改全部页面为懒加载，修复vue修改无法立即显现的BUG ([566ae9c](https://github.com/ocsjs/ocs-desktop/commit/566ae9ce8fee0070241b20bb847b2e1d7a71371e))


### Performance Improvements

* 添加监控窗口提示动态显示 ([e69977a](https://github.com/ocsjs/ocs-desktop/commit/e69977af7746165c0bbd1e21abe79eaf55c42ed4))



## [2.9.10](https://github.com/ocsjs/ocs-desktop/compare/2.9.9...2.9.10) (2025-10-14)


### Bug Fixes

* 取消安装位置修改功能，防止用户随意修改安装位置导致的一系列问题 ([dad972d](https://github.com/ocsjs/ocs-desktop/commit/dad972de87a2a18f2f287cfa8a682c05ea991835))



## [2.9.9](https://github.com/ocsjs/ocs-desktop/compare/2.9.8...2.9.9) (2025-10-12)



## [2.9.8](https://github.com/ocsjs/ocs-desktop/compare/2.9.6...2.9.8) (2025-10-12)


### Bug Fixes

* 修复英文环境下无法安装脚本的BUG ([2abb065](https://github.com/ocsjs/ocs-desktop/commit/2abb065ea9f30e2d960dc4a43d448813cc046622))
* 修复MAC无法解析本地浏览器版本，以及解压内置浏览器错误的BUG ([17e039b](https://github.com/ocsjs/ocs-desktop/commit/17e039bf02a0d1bbf19ce194b1ded0804657c1b7))



## [2.9.6](https://github.com/ocsjs/ocs-desktop/compare/2.9.5...2.9.6) (2025-10-10)


### Bug Fixes

* 持续修复mac和linux版本无法读取到内置浏览器的BUG ([97e7489](https://github.com/ocsjs/ocs-desktop/commit/97e7489913a3aa3da2d0fd9e2613cacfb121f663))



## [2.9.5](https://github.com/ocsjs/ocs-desktop/compare/2.9.4...2.9.5) (2025-10-10)


### Bug Fixes

* 持续修复mac和linux版本无法读取到内置浏览器的BUG ([05ccfa9](https://github.com/ocsjs/ocs-desktop/commit/05ccfa9fa0a6ed72024eb6fbb6c0cdd116fe3393))



## [2.9.4](https://github.com/ocsjs/ocs-desktop/compare/2.9.3...2.9.4) (2025-10-10)


### Bug Fixes

* 修复mac和linux版本无法读取到内置浏览器的BUG ([f59b172](https://github.com/ocsjs/ocs-desktop/commit/f59b17262a560c2d74f01b04c98fa379fbd62818))



## [2.9.3](https://github.com/ocsjs/ocs-desktop/compare/2.9.2...2.9.3) (2025-10-09)


### Bug Fixes

* 修复环境监测时读取本地路径为空报错的BUG ([27d7f20](https://github.com/ocsjs/ocs-desktop/commit/27d7f208d14feff9e0786166a30f1262903f1a42))



## [2.9.2](https://github.com/ocsjs/ocs-desktop/compare/2.9.0...2.9.2) (2025-10-08)


### Bug Fixes

* 修复软件更新文件无法访问，导致软件被删除的BUG ([8f9eb62](https://github.com/ocsjs/ocs-desktop/commit/8f9eb629796d6131273a9ff168ceeb3111689fc8))
* 修复软件无法同步的BUG，优化OCS配置文案 ([4fde7c7](https://github.com/ocsjs/ocs-desktop/commit/4fde7c7454c52b63c54071045528a9d750b38318))



# [2.9.0](https://github.com/ocsjs/ocs-desktop/compare/2.8.21...2.9.0) (2025-10-07)


### Bug Fixes

* 添加应用中心界面其他拓展加载方法动态文案 ([d013408](https://github.com/ocsjs/ocs-desktop/commit/d0134083159bc02ca2d1a9db92b6b422aadc0ca5))
* 修复切换版本后依然无法安装指定版本的BUG ([9cf85e4](https://github.com/ocsjs/ocs-desktop/commit/9cf85e4520f1a5aa3c2d9917063b821021a8be1f))
* 修复油猴拓展无法降级的BUG ([2abcf6a](https://github.com/ocsjs/ocs-desktop/commit/2abcf6a6599ca53eb70e6318bfbaabf1b7775354))
* 修复资源下载器文件判断问题 ([e8fae55](https://github.com/ocsjs/ocs-desktop/commit/e8fae5576b7b57c2225ea485e93df909111b97f0))
* 修改监控教程文案 ([8d65e47](https://github.com/ocsjs/ocs-desktop/commit/8d65e47acff88e038bce6628f0c198da593372de))
* 优化资源加载接口的缓存功能，防止多次重复加载 ([4e9a1f9](https://github.com/ocsjs/ocs-desktop/commit/4e9a1f941a8d7d3da872998117abb2af9b8bf54d))


### Features

* 添加各个页面的动态说明信息更新/显示功能 ([564b9b8](https://github.com/ocsjs/ocs-desktop/commit/564b9b8b79d9da96ba715812d9327f48fdc491ec))
* 添加环境监测功能，一键修复功能 ([54b47c4](https://github.com/ocsjs/ocs-desktop/commit/54b47c4a661f951e00a8368ffe9f791f075aa212))
* 添加同步开关读取接口，防止非软件辅助页面OCS脚本同步配置 ([9d9b4f1](https://github.com/ocsjs/ocs-desktop/commit/9d9b4f12d4cf8aa9783a10469d4a16f9dfed6016))
* 重构初始化设置功能，提供一键修复各种问题的功能，包括浏览器版本和拓展版本自动修复 ([2277c04](https://github.com/ocsjs/ocs-desktop/commit/2277c04169e4edba79ee0302641f63582d235a31))


### Performance Improvements

* 添加浏览器路径自定义开关按钮，防止小白误修改 ([df2b952](https://github.com/ocsjs/ocs-desktop/commit/df2b9529bb21fa3633821a01ba7af545cbf827dc))



## [2.8.21](https://github.com/ocsjs/ocs-desktop/compare/2.8.19...2.8.21) (2025-09-30)


### Bug Fixes

* 优化脚本主页和链接打开方式 ([e7903de](https://github.com/ocsjs/ocs-desktop/commit/e7903ded373eed467445d8fa665eb1f6c6290ea2))



## [2.8.19](https://github.com/ocsjs/ocs-desktop/compare/2.8.14...2.8.19) (2025-09-30)


### Bug Fixes

* 添加更多错误信息 ([6fa9d59](https://github.com/ocsjs/ocs-desktop/commit/6fa9d5970f8da4b8833d6651437139228926ea95))
* 修复MAC和Linux版本没有内置浏览器的BUG ([90cd314](https://github.com/ocsjs/ocs-desktop/commit/90cd314ab5a0ea65e00be78dff39e9a1b4caef41))


### Features

* 优化用户脚本列表页面 ([e8a1de4](https://github.com/ocsjs/ocs-desktop/commit/e8a1de48dff1d97fbedf52e04c8b759983415665))


### Performance Improvements

* 添加元素查找超时错误翻译 ([76812e0](https://github.com/ocsjs/ocs-desktop/commit/76812e0bbfdd85d1ed239c0d4d3d40a4e0216dcb))
* 优化本地脚本不存在提示 ([1483618](https://github.com/ocsjs/ocs-desktop/commit/14836187d746243ba009d750807ea4dc011d1567))



## [2.8.14](https://github.com/ocsjs/ocs-desktop/compare/2.8.12...2.8.14) (2025-09-26)


### Bug Fixes

* 修复导航页全部图标无法显示的BUG ([fa53c26](https://github.com/ocsjs/ocs-desktop/commit/fa53c26135efeed7b25f2ab5617f29b972dc9e59))


### Features

* 添加批量删除浏览器标签功能 ([4ab79a1](https://github.com/ocsjs/ocs-desktop/commit/4ab79a1dc34c6887efd6134580ef3d30e3b069c9))



## [2.8.12](https://github.com/ocsjs/ocs-desktop/compare/2.8.10...2.8.12) (2025-09-26)


### Bug Fixes

* 添加拓展版本检测，版本低于MV2强制退出 ([608e482](https://github.com/ocsjs/ocs-desktop/commit/608e482ace23c914b14751b175da3e9459fb235f))
* 修复拓展在开启开发者后无法使用的BUG，优化插件安装流程 ([b7b329a](https://github.com/ocsjs/ocs-desktop/commit/b7b329a41fb563f27d7a01439a6f03a659737992))



## [2.8.10](https://github.com/ocsjs/ocs-desktop/compare/2.8.9...2.8.10) (2025-09-26)



## [2.8.9](https://github.com/ocsjs/ocs-desktop/compare/2.8.8...2.8.9) (2025-09-25)



## [2.8.8](https://github.com/ocsjs/ocs-desktop/compare/2.8.7...2.8.8) (2025-09-25)



## [2.8.7](https://github.com/ocsjs/ocs-desktop/compare/2.8.5...2.8.7) (2025-09-25)


### Bug Fixes

* 优化脚本安装逻辑，兼容油猴英文安装按钮 ([1457f0f](https://github.com/ocsjs/ocs-desktop/commit/1457f0fb44d094ada421ef517be59812a3d30561))


### Performance Improvements

* 添加错误信息动态修改功能 ([1e83f94](https://github.com/ocsjs/ocs-desktop/commit/1e83f94c92afb3a4bc434afb1ad3355756a67de2))



## [2.8.5](https://github.com/ocsjs/ocs-desktop/compare/2.8.4...2.8.5) (2025-06-15)


### Bug Fixes

* 添加 lock 文本进行版本控制 ([dde388f](https://github.com/ocsjs/ocs-desktop/commit/dde388fc4f186aeab0f3293259148cca790597f8))
* **script:** 修复存储监听变化自动保存功能 ([498e444](https://github.com/ocsjs/ocs-desktop/commit/498e44444e3cd5cded2de653f2c81e2c1e39dccb))



## [2.8.4](https://github.com/ocsjs/ocs-desktop/compare/2.8.3...2.8.4) (2025-06-07)


### Features

* 对数据加密功能添加开启按钮，不强制加密 ([3215878](https://github.com/ocsjs/ocs-desktop/commit/3215878298ab70c6a94f3a87fd7d1a07c5dfc10b))



## [2.8.3](https://github.com/ocsjs/ocs-desktop/compare/2.8.2...2.8.3) (2025-06-03)


### Performance Improvements

* 浏览器路径添加更明显的下拉框提示 ([ebffd24](https://github.com/ocsjs/ocs-desktop/commit/ebffd249550e5d3c9ab1faf31add5be2bea3c36e))



## [2.8.2](https://github.com/ocsjs/ocs-desktop/compare/2.8.1...2.8.2) (2025-06-03)



## [2.8.1](https://github.com/ocsjs/ocs-desktop/compare/2.8.0...2.8.1) (2025-06-03)


### Bug Fixes

* 尝试修复 MacOS 在 github ci 中的错误 ([626b8e6](https://github.com/ocsjs/ocs-desktop/commit/626b8e697805b8ab10bb0e503dd7bc97c6a70931))



# [2.8.0](https://github.com/ocsjs/ocs-desktop/compare/2.7.20...2.8.0) (2025-06-03)


### Bug Fixes

* 兼容mac监控功能使用提示 ([1bbf3bf](https://github.com/ocsjs/ocs-desktop/commit/1bbf3bfad8c297d797754f529f60a9cba21a95cc))
* 添加异常报错捕获 ([9eb1e30](https://github.com/ocsjs/ocs-desktop/commit/9eb1e30969b037e9acca33f60db5abc9eac952de))
* 修复选择浏览器路径后无法自动清理缓存的BUG ([0174baa](https://github.com/ocsjs/ocs-desktop/commit/0174baab42ef71bcc88a685913677c58fdee3801))
* 优化浏览器路径配置后移除缓存逻辑 ([79c9978](https://github.com/ocsjs/ocs-desktop/commit/79c997856319f3696b8c2047b04c9b35e1b5c193))


### Features

* 添加自动构建内置浏览器功能 ([c1cdc5f](https://github.com/ocsjs/ocs-desktop/commit/c1cdc5fd128c0bef8ae68ff2f155fe63fe89c930))
* 新增软件内置谷歌浏览器-ChromeForTest ([a38b8b3](https://github.com/ocsjs/ocs-desktop/commit/a38b8b3c8e67f148a4a0beb14397e3c5773a4839))


### Performance Improvements

* 解决浏览器路径缓存清空有弹窗闪过,将适当延迟弹窗显示时间 ([41c0067](https://github.com/ocsjs/ocs-desktop/commit/41c0067d0ede741707398512e93f82c11f64161a))



## [2.7.20](https://github.com/ocsjs/ocs-desktop/compare/2.7.18...2.7.20) (2025-05-12)


### Performance Improvements

* 优化Edge异常启动解决方法 ([df2442c](https://github.com/ocsjs/ocs-desktop/commit/df2442c8e5a2228a8b0429e617c7793e46ef26b1))
* 在软件设置浏览器路径中添加自动浏览器路径填写提示菜单 ([665826a](https://github.com/ocsjs/ocs-desktop/commit/665826ad84a02876bbb2847b4ea110ffeb8a7b33))



## [2.7.18](https://github.com/ocsjs/ocs-desktop/compare/2.7.17...2.7.18) (2025-05-12)


### Bug Fixes

* 修复OCS软件标签页无法访问的BUG ([c751c28](https://github.com/ocsjs/ocs-desktop/commit/c751c2861bdcc0a40bbdb46b087415d4deec30c5))



## [2.7.17](https://github.com/ocsjs/ocs-desktop/compare/2.7.5...2.7.17) (2025-05-11)


### Bug Fixes

* 持续优化错误处理 ([6555bcb](https://github.com/ocsjs/ocs-desktop/commit/6555bcb48497460c42e008c4cef248b38ddf4e82))
* 如果本地脚本被删除后启动时添加提示 ([f242225](https://github.com/ocsjs/ocs-desktop/commit/f24222546212f2771c63c35d20d7f6077d10f7c3))
* 修复浏览器标签添加的时候会报错的BUG ([5c0aa79](https://github.com/ocsjs/ocs-desktop/commit/5c0aa79d9be199e2d15194a820ab8a2f741677ee))
* 修复职教云新版无法自动登录的BUG ([c3248a0](https://github.com/ocsjs/ocs-desktop/commit/c3248a08b332a0261919fd939057e184ea8b8551))
* 移除多余的第三方依赖库 ([70c234f](https://github.com/ocsjs/ocs-desktop/commit/70c234f5eb21bd49b9549d614b14d1e634006ff4))
* 优化错误处理 ([c9399f9](https://github.com/ocsjs/ocs-desktop/commit/c9399f96f7b150a9e61457b87d282e88a1b3423f))
* 优化浏览器自动安装脚本逻辑 ([2a6bdb6](https://github.com/ocsjs/ocs-desktop/commit/2a6bdb633a93659ef2957048ac19b4822cdc625b))
* 优化应用列表内容样式，支持小尺寸页面 ([b74c4cd](https://github.com/ocsjs/ocs-desktop/commit/b74c4cd4a4432d0a62a8d3f27118551c4b16160a))


### Performance Improvements

* 持续对小尺寸界面进行优化，添加部分按钮的图标 ([aa6e8ce](https://github.com/ocsjs/ocs-desktop/commit/aa6e8ce5075d1ad327eae8edaf54716554976bac))
* 当浏览器异常关闭时提示解决方法 ([44a4dda](https://github.com/ocsjs/ocs-desktop/commit/44a4ddaedb115235d9eeae4de7c32542f6c8b919))
* 优化一键初始化提示 ([c4249a4](https://github.com/ocsjs/ocs-desktop/commit/c4249a4d86989af079b9b010c64c0380bed4f1da))



## [2.7.5](https://github.com/ocsjs/ocs-desktop/compare/2.7.4...2.7.5) (2025-05-06)


### Bug Fixes

* **script:** 更新底层依赖，修复大部分用户edge浏览器无法启动的BUG，移除多余依赖 ([daea8de](https://github.com/ocsjs/ocs-desktop/commit/daea8de501761e5afe6bfee1af850996fd2de259))



## [2.7.4](https://github.com/ocsjs/ocs-desktop/compare/2.7.1...2.7.4) (2025-05-05)


### Bug Fixes

* 修复监控帧率设置读取问题 ([056ac10](https://github.com/ocsjs/ocs-desktop/commit/056ac109f9dddec28c14300f2e94a8a2a50c83fc))
* 修复数据加密后主进程无法读取渲染进程数据问题 ([1e76983](https://github.com/ocsjs/ocs-desktop/commit/1e76983bf195ef3b64cb50740c1256801341ad42))
* 优化脚本自动更新逻辑，添加强制更新脚本开关 ([b6a00f5](https://github.com/ocsjs/ocs-desktop/commit/b6a00f50964b578df5dcba5cb1960be0035f7d61))



## [2.7.1](https://github.com/ocsjs/ocs-desktop/compare/2.7.0...2.7.1) (2025-04-30)


### Bug Fixes

* 修复上个版本软件无法自动更新的BUG ([75a4535](https://github.com/ocsjs/ocs-desktop/commit/75a45354d739af633eb8881ec3eda95fcd3663c9))



# [2.7.0](https://github.com/ocsjs/ocs-desktop/compare/2.6.25...2.7.0) (2025-04-30)



## [2.6.25](https://github.com/ocsjs/ocs-desktop/compare/2.6.24...2.6.25) (2025-04-30)


### Features

* 添加更新日志查看功能 ([3782223](https://github.com/ocsjs/ocs-desktop/commit/378222381ef61dad6ce40a98bec13d7685d2810f))



## [2.6.24](https://github.com/ocsjs/ocs-desktop/compare/2.6.23...2.6.24) (2025-03-12)


### Bug Fixes

* 继续优化浏览器缓存路径更换和缓存清空逻辑 ([1abf753](https://github.com/ocsjs/ocs-desktop/commit/1abf7533c9cf192f72bbfaa286834e837bf1f7d7))



## [2.6.23](https://github.com/ocsjs/ocs-desktop/compare/2.6.22...2.6.23) (2025-03-12)


### Features

* 添加自动打开浏览器拓展开发者模式功能 ([be503b8](https://github.com/ocsjs/ocs-desktop/commit/be503b8e7b988bbccf4ca2b7fcfe9ce7dff46df8))



## [2.6.22](https://github.com/ocsjs/ocs-desktop/compare/2.6.21...2.6.22) (2025-03-09)


### Bug Fixes

* 删除 mac ia32 打包 ([fec865d](https://github.com/ocsjs/ocs-desktop/commit/fec865d5a0254ca551d48f8d6af32058b8715834))



## [2.6.21](https://github.com/ocsjs/ocs-desktop/compare/2.6.20...2.6.21) (2025-03-09)


### Bug Fixes

* 移除 linux 和 mac ia32 打包 ([0fe948c](https://github.com/ocsjs/ocs-desktop/commit/0fe948c67d3e73ec017e4ce02e15752e60c3f6ca))



## [2.6.20](https://github.com/ocsjs/ocs-desktop/compare/2.6.10...2.6.20) (2025-03-09)


### Bug Fixes

* 添加浏览器置顶提示 ([cc71099](https://github.com/ocsjs/ocs-desktop/commit/cc710990cb63046d51fc667b6e8003601145fd54))
* 修复导航页报错，以及异常捕获优化 ([322ffd4](https://github.com/ocsjs/ocs-desktop/commit/322ffd45a32f78a0060e89ac8f92cae80b0bb9fd))
* 修复浏览器缓存更换路径时无法删除BUG ([4c62b1f](https://github.com/ocsjs/ocs-desktop/commit/4c62b1f11dedc1a36d06b2387f9ceb79289c51ca))
* 修复远程同步调用方法 ([c91cbbc](https://github.com/ocsjs/ocs-desktop/commit/c91cbbc68583c272f8c59e9a0537357339b197dc))
* 优化类型检测 ([a4a467e](https://github.com/ocsjs/ocs-desktop/commit/a4a467edf682bcb41f11f4aee162dffac14e94e2))


### Features

* 更新 Electron 23.0.0 => 35.0.0，并添加 window arm 版本以及其他版本支持 ([2c5ec09](https://github.com/ocsjs/ocs-desktop/commit/2c5ec0907b8252bb8d5cadecc54554129e085f4f))
* 添加本地用户数据加密功能 ([a745816](https://github.com/ocsjs/ocs-desktop/commit/a745816c720a6533d2b991113cbd74dcb434bc4f))
* 添加浏览器原版弹窗启用功能，解决浏览器弹窗无法弹出，只弹出一瞬间的BUG ([d24df18](https://github.com/ocsjs/ocs-desktop/commit/d24df180d4331f577b158e0ffe0ebd62e3dd01d6))
* 添加软件右键菜单 ([9c122ad](https://github.com/ocsjs/ocs-desktop/commit/9c122ad34cb1d2d8f233f91a6be2f45d73de81c7))


### Performance Improvements

* 调整软件最小尺寸限制 ([502358f](https://github.com/ocsjs/ocs-desktop/commit/502358f6f4e8993ff5243ab2ef824dd6e5c31906))



## [2.6.10](https://github.com/ocsjs/ocs-desktop/compare/2.6.9...2.6.10) (2024-11-14)


### Bug Fixes

* 修复智慧职教无法自动登录的BUG ([00d91e5](https://github.com/ocsjs/ocs-desktop/commit/00d91e5891ba7706dba94be663b3302950ae3acf))



## [2.6.9](https://github.com/ocsjs/ocs-desktop/compare/2.6.8...2.6.9) (2024-09-18)



## [2.6.8](https://github.com/ocsjs/ocs-desktop/compare/2.6.7...2.6.8) (2024-07-03)


### Bug Fixes

* **web:** 修复标签颜色问题 ([83b735f](https://github.com/ocsjs/ocs-desktop/commit/83b735ffc3dc1e559680a97767ccae76dff64b02))
* **web:** 优化自动化程序填写后自动去前后空格 ([70d3edb](https://github.com/ocsjs/ocs-desktop/commit/70d3edbec62958f9e537bb7048ad789cd1c69efd))



## [2.6.7](https://github.com/ocsjs/ocs-desktop/compare/2.6.6...2.6.7) (2024-05-04)



## [2.6.6](https://github.com/ocsjs/ocs-desktop/compare/2.6.5...2.6.6) (2024-05-04)


### Bug Fixes

* 适配最新版的OCS配置 ([66c6d44](https://github.com/ocsjs/ocs-desktop/commit/66c6d44a843c5f7deb7659d002828aea8928ef39))



## [2.6.5](https://github.com/ocsjs/ocs-desktop/compare/2.6.4...2.6.5) (2024-03-24)


### Bug Fixes

* 修改项目运行教程步骤 ([2003e44](https://github.com/ocsjs/ocs-desktop/commit/2003e4470df6d3443acc630ed71ce8d9f70dc706))
* **app:** 修复修改缓存后，缓存文件夹的浏览器缓存文件依然存在的BUG ([332f384](https://github.com/ocsjs/ocs-desktop/commit/332f384b80a2a8f30ba524193e6759f50357d945))
* **app:** 修改压缩库 ([1bf163a](https://github.com/ocsjs/ocs-desktop/commit/1bf163a829496085cb3e246ad99b4b9db94958de))
* **web:** 修复因为修改缓存文件导致的整个文件夹清空BUG ([18aba47](https://github.com/ocsjs/ocs-desktop/commit/18aba476bb263c65f1309d49acb4772b36c77611))



## [2.6.4](https://github.com/ocsjs/ocs-desktop/compare/2.6.3...2.6.4) (2024-02-28)


### Bug Fixes

* **app:** 持续修复软件辅助BUG ([6a8748d](https://github.com/ocsjs/ocs-desktop/commit/6a8748da24090eb32c2fe9348de20da98ba1c55c))



## [2.6.3](https://github.com/ocsjs/ocs-desktop/compare/2.6.2...2.6.3) (2024-02-28)


### Bug Fixes

* **app:** 优化软件辅助 screenshot 返回值 ([7d8b916](https://github.com/ocsjs/ocs-desktop/commit/7d8b916e6947eacb91366d104886b175272006e8))



## [2.6.2](https://github.com/ocsjs/ocs-desktop/compare/2.6.0...2.6.2) (2024-02-28)


### Bug Fixes

* **app:** 提高应用权限，解决无法操作更新文件的BUG ([c20d7b7](https://github.com/ocsjs/ocs-desktop/commit/c20d7b7c2c856378041d62ea0c285390a8021230))
* **app:** 优化软件辅助功能 ([e258af0](https://github.com/ocsjs/ocs-desktop/commit/e258af02185c52024cd1ce5878a8f308348a6f01))



# [2.6.0](https://github.com/ocsjs/ocs-desktop/compare/2.5.2...2.6.0) (2024-02-26)


### Bug Fixes

* **web:** 忽略更换浏览器时出现的删除错误 ([c930d8b](https://github.com/ocsjs/ocs-desktop/commit/c930d8b7eb971203fe768dd2e084ca053b4fce43))


### Features

* 将更新页面修改成软件内弹窗 ([5bab185](https://github.com/ocsjs/ocs-desktop/commit/5bab185cf22b41d4f741d31fe8ada24175d135f9))
* **all:** 添加浏览器与软件的双向识别系统 ([844091b](https://github.com/ocsjs/ocs-desktop/commit/844091b13d1b64fae03ece0842ad063372cc2e29))
* **web:** 新增监控帧率选择 ([751c84c](https://github.com/ocsjs/ocs-desktop/commit/751c84c2994b06ab41524a5d907f6246830c1049))
* **web:** 优化更新页面 ([a4cd72f](https://github.com/ocsjs/ocs-desktop/commit/a4cd72fdb45d23ba275155104bb53de5c1e6b6fd))
* **web:** 优化监控帧率选择，优化监控获取算法 ([2d656b0](https://github.com/ocsjs/ocs-desktop/commit/2d656b0884ee67914d0df40aab6a153769961b21))


### Performance Improvements

* **app:** 优化软件辅助类型提升以及代码，使用反射技术实现API一致 ([6a761f8](https://github.com/ocsjs/ocs-desktop/commit/6a761f87e911059b0e5916c56ff28694b2edc4b5))
* **web:** 当软件已经设置浏览器路径后，初始化功能自动读取软件设置的浏览器路径 ([5b4d1e0](https://github.com/ocsjs/ocs-desktop/commit/5b4d1e05dbe3712c49a599cbf19494c7850ca93f))
* **web:** 添加应用中心添加其他拓展的教程方法 ([3e7d616](https://github.com/ocsjs/ocs-desktop/commit/3e7d61628bba30226933fd207c02ffe80765dd65))
* **web:** 优化用户脚本关闭提示 ([e1b7641](https://github.com/ocsjs/ocs-desktop/commit/e1b764166804b51a38c41af79faccab4fe0931cb))



## [2.5.2](https://github.com/ocsjs/ocs-desktop/compare/2.5.0...2.5.2) (2023-11-10)


### Bug Fixes

* 修复当拓展页面无法加载时不自动安装脚本的BUG ([9766c4a](https://github.com/ocsjs/ocs-desktop/commit/9766c4a9af04e4515955f37ec64c2c6e68b0703b))
* 修改默认侧边栏文字为展开状态，并优化样式 ([34106a8](https://github.com/ocsjs/ocs-desktop/commit/34106a841e84f4d8227148d0c5649800ecd42146))
* **web:** 修改删除间隔为200毫秒 ([5110ebf](https://github.com/ocsjs/ocs-desktop/commit/5110ebfe757ae4b3bd89ef75e8f7d94d1146b1fb))
* **web:** 优化错误处理 ([97e782b](https://github.com/ocsjs/ocs-desktop/commit/97e782b5dc725a8e988a4a3d66659efd31a93ce8))


### Features

* **web:** 优化批量操作，使得批量操作途中可以进行暂停 ([8fbee99](https://github.com/ocsjs/ocs-desktop/commit/8fbee99f4bc94f8a689e86799252713a88f058fc))



# [2.5.0](https://github.com/ocsjs/ocs-desktop/compare/2.4.7...2.5.0) (2023-11-04)


### Bug Fixes

* 只打包 ubuntu 系统的软件 ([6f06ab6](https://github.com/ocsjs/ocs-desktop/commit/6f06ab6f385476159bc09c346786fa6edb3a00fa))
* **app:** 添加验证码识别模块安装提示 ([d5dc301](https://github.com/ocsjs/ocs-desktop/commit/d5dc301b777b54bdd4d03feab2629ae7a7deea4b))


### Features

* 添加Github Action 自动打包功能 ([932b6a1](https://github.com/ocsjs/ocs-desktop/commit/932b6a1b19c64c64b8affed09e862c0d01c22ed8))
* 添加Github Action 自动打包功能 ([bd1d74c](https://github.com/ocsjs/ocs-desktop/commit/bd1d74c8abc7f3e8e9d7332a95024d8653f3c555))
* 添加Github Action 自动打包功能 ([c2632df](https://github.com/ocsjs/ocs-desktop/commit/c2632df5ba976d52d66fed51932dff84de105db8))



## [2.4.7](https://github.com/ocsjs/ocs-desktop/compare/2.4.2...2.4.7) (2023-11-03)


### Bug Fixes

* 优化夜间模式的颜色 ([2166616](https://github.com/ocsjs/ocs-desktop/commit/21666167490d6a0f7be021eef3f7899c5b8c0bbf))
* **app:** 优化网络卡顿时无法安装脚本的BUG ([77adbf9](https://github.com/ocsjs/ocs-desktop/commit/77adbf950cbfc8f461d6a990049659f850e07a86))
* **web:** 修复mac资源下载BUG，优化夜间样式 ([a8aa70d](https://github.com/ocsjs/ocs-desktop/commit/a8aa70d459edf1e2a0e6dc76dc12fb702edb9c76))


### Features

* 新增OCS桌面版 MAC 版本适配 ([da2e91a](https://github.com/ocsjs/ocs-desktop/commit/da2e91ab76dbf5884e8e3aaf87f27e23e871168b))
* **all:** 添加软件浏览器缓存路径修改功能 ([739c05a](https://github.com/ocsjs/ocs-desktop/commit/739c05a098034a7105845d53be88ea8c75bbe7c0))
* **script:** 新增OCS 桌面版 MAC 版本的 OCR 适配 ([1b5f72a](https://github.com/ocsjs/ocs-desktop/commit/1b5f72a909d355cf51d162fcbdf04c4cd15cfa83))
* **web:** 在批量启动方法中新增顺序启动和延时启动功能 ([e6da600](https://github.com/ocsjs/ocs-desktop/commit/e6da600dd03158c83637b55fe942bc967eada705))



## [2.4.2](https://github.com/ocsjs/ocs-desktop/compare/2.4.1...2.4.2) (2023-10-15)


### Bug Fixes

* **app:** 优化窗口大小调整功能 ([8e9860d](https://github.com/ocsjs/ocs-desktop/commit/8e9860dc81ae3cc4783d90f530fbce127b957fd8))



## [2.4.1](https://github.com/ocsjs/ocs-desktop/compare/2.4.0...2.4.1) (2023-09-24)


### Features

* **app:** 添加设置窗口大小功能，配合脚本使用 ([1b8c207](https://github.com/ocsjs/ocs-desktop/commit/1b8c207b57229aa55779afd39e1f7b6f6fc79f61))



# [2.4.0](https://github.com/ocsjs/ocs-desktop/compare/2.3.1...2.4.0) (2023-09-22)



## [2.3.1](https://github.com/ocsjs/ocs-desktop/compare/2.2.5...2.3.1) (2023-08-17)


### Bug Fixes

* **app:** 优化软件自动登录脚本，使用 page.fill 代替 page.click 防止用户保存密码导致浏览器自动填充密码造成密码2次输入。 ([12c34ff](https://github.com/ocsjs/ocs-desktop/commit/12c34ffc98def627c52220f46b79e982ad8f67b2))


### Features

* 优化侧边栏样式，优化脚本列表样式，新增脚本版本切换功能，优化脚本详情信息显示 ([678a133](https://github.com/ocsjs/ocs-desktop/commit/678a1335179f51521eac29be71f47c2a6a6e73f8))



## [2.2.5](https://github.com/ocsjs/ocs-desktop/compare/2.2.4...2.2.5) (2023-06-12)


### Bug Fixes

* update apis ([03d09f2](https://github.com/ocsjs/ocs-desktop/commit/03d09f2f99e29fbf2d96aa648ced18a70d381da1))



## [2.2.4](https://github.com/ocsjs/ocs-desktop/compare/2.2.3...2.2.4) (2023-06-12)


### Bug Fixes

* **web:** 优化资源加载器，因为多个版本无法检测导致浏览器加载很多脚本管理器 ([d006b0c](https://github.com/ocsjs/ocs-desktop/commit/d006b0c0c059d2184fc16c94c646a7f287ed87cf))



## [2.2.3](https://github.com/ocsjs/ocs-desktop/compare/2.2.2...2.2.3) (2023-05-31)


### Bug Fixes

* **web:** 修复加载本地脚本时应该指定为只有 .user.js 才能加载 ([8cc7114](https://github.com/ocsjs/ocs-desktop/commit/8cc71149b2e97084d35bacf3f40d2dd543fee20e))



## [2.2.2](https://github.com/ocsjs/ocs-desktop/compare/2.2.1...2.2.2) (2023-05-31)



## [2.2.1](https://github.com/ocsjs/ocs-desktop/compare/911ede6cea9fc7f11d972d5cba0d75e24a46de1e...2.2.1) (2023-05-31)


### Bug Fixes

* **all:** 优化浏览器启动以及各种加载逻辑 ([b00e72a](https://github.com/ocsjs/ocs-desktop/commit/b00e72a03d4df544ccfdf9c33ecc5de9cf42b689))
* **app:** 优化加载 args ([911ede6](https://github.com/ocsjs/ocs-desktop/commit/911ede6cea9fc7f11d972d5cba0d75e24a46de1e))
* **app:** 优化浏览器启动 ([4ab7484](https://github.com/ocsjs/ocs-desktop/commit/4ab74845892a4cb74e963329089cb5d3c18e51a5))
* **web:** 更新脚本猫搜索 ([a69d095](https://github.com/ocsjs/ocs-desktop/commit/a69d0958890edeff65c60bb5ff58a8ffe0a8359f))
* **web:** 修复当用户修改浏览器路径时旧版缓存与新版浏览器无法兼容使用的BUG ([1613f2b](https://github.com/ocsjs/ocs-desktop/commit/1613f2b8aa08f51d18738a5e0995138fe9f277db))
* **web:** 修复导出数据中的缓存路径是绝对路径导致其他电脑无法使用 ([decba81](https://github.com/ocsjs/ocs-desktop/commit/decba81d83b5e4442781f338011cd5818847e531))
* **web:** 优化软件数据导入 ([edec0c1](https://github.com/ocsjs/ocs-desktop/commit/edec0c19a06c579c1318f43bd4d83b91ae8a1c8f))


### Features

* **app:** 新增职教云-账号密码登录自动化程序 ([685fcf5](https://github.com/ocsjs/ocs-desktop/commit/685fcf54feed8d5df09a557b6fa6e685a8a7e4a0))
* **app:** 新增智慧职教-账号密码登录自动化程序 ([96d2eb1](https://github.com/ocsjs/ocs-desktop/commit/96d2eb1bfe6befd65dd71e527758ed58d71cf0fe))
* **web:** 添加浏览器缓存清除功能 ([52431c3](https://github.com/ocsjs/ocs-desktop/commit/52431c3f41a7cbc2f7168bbeba4f70c0e2e4a438))
* **web:** 新增可添加网络脚本的功能 ([e2919fe](https://github.com/ocsjs/ocs-desktop/commit/e2919fe894df82f663936926f5205d6fae890c8a))
