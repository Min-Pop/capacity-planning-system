const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await context.newPage();

    const logs = [];
    page.on('console', msg => {
        const text = msg.text();
        if (text.includes('[ChartRenderer]') || text.includes('echarts') || text.includes('Failed')) {
            logs.push({ type: msg.type(), text });
        }
    });

    try {
        await page.goto('http://localhost:3004/login', { waitUntil: 'networkidle' });
        await page.fill('input[type="text"], input[name="username"], #username', 'admin');
        await page.fill('input[type="password"], input[name="password"], #password', '123456');
        await page.click('button[type="submit"]');
        await page.waitForURL('http://localhost:3004/', { timeout: 10000 });
        await page.waitForTimeout(3000);

        // 切换到交付风险视图
        const deliveryTab = await page.locator('text=交付风险').first();
        if (await deliveryTab.isVisible()) await deliveryTab.click();
        await page.waitForTimeout(5000);

        console.log('Console logs:');
        logs.forEach((log, i) => console.log(`  ${i + 1}. [${log.type}] ${log.text}`));

        // 手动测试 echarts
        const manualResult = await page.evaluate(() => {
            const div = document.createElement('div');
            div.style.cssText = 'width:300px;height:200px;position:fixed;top:10px;left:10px;z-index:9999;background:#333;';
            document.body.appendChild(div);
            try {
                const chart = echarts.init(div, 'dark');
                chart.setOption({ series: [{ type: 'pie', radius: '50%', data: [{ value: 10, name: 'A' }] }] });
                return { success: true, canvasCount: div.querySelectorAll('canvas').length };
            } catch (e) {
                return { success: false, error: e.message, echartsType: typeof echarts, hasInit: typeof echarts?.init };
            }
        });
        console.log('Manual echarts test:', JSON.stringify(manualResult, null, 2));

        await page.screenshot({ path: 'screenshots/test-chart-console.png' });

    } catch (err) {
        console.error('Test failed:', err.message);
    } finally {
        await browser.close();
    }
})();
