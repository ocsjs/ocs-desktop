/**
 * 示例站点-页面验证（动态自动化脚本 DynamicAutomationScript / DAS 最小真实示例）。
 *
 * 流程：访问目标地址 → 输出标题/H1 → 断言 H1 包含预期文本。
 * 全程仅使用 page:read / page:write 权限内的选择器 API。
 *
 * @param {object} page     RPC 页面代理（仅 grant 内方法可用）
 * @param {{ loginUrl: string, expectText: string }} configs  调试面板填写的配置值
 */
module.exports = async function run(page, configs) {
	console.log('开始访问:', configs.loginUrl);
	const finalUrl = await page.goto(configs.loginUrl);
	console.log('页面加载完成:', finalUrl);

	const title = await page.title();
	console.log('页面标题:', title);

	const heading = await page.text('h1');
	console.log('H1 内容:', heading);

	if (!heading || !heading.includes(configs.expectText)) {
		throw new Error(`验证失败：H1 不包含 "${configs.expectText}"（实际: ${heading}）`);
	}
	console.log('验证通过 ✓');
};
