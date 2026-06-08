const { chromium } = require('playwright');
const path = require('path');

(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await context.newPage();

    try {
        // 登录
        await page.goto('http://localhost:3004/login', { waitUntil: 'networkidle' });
        await page.fill('input[type="text"], input[name="username"], #username', 'admin');
        await page.fill('input[type="password"], input[name="password"], #password', '123456');
        await page.click('button[type="submit"]');
        await page.waitForURL('http://localhost:3004/', { timeout: 10000 });
        await page.waitForTimeout(2000);

        // 点击"交付风险"视图标签
        const deliveryTab = await page.locator('text=交付风险').first();
        if (await deliveryTab.isVisible()) {
            await deliveryTab.click();
            console.log('Clicked 交付风险 tab');
        }
        await page.waitForTimeout(3000);

        // 截图
        await page.screenshot({ path: path.join(__dirname, 'screenshots', 'test-delivery-view.png'), fullPage: true });
        console.log('Screenshot saved');

        // 检查图表数据
        const chartData = await page.evaluate(() => {
            return window.__chartDataMap || {};
        });
        console.log('Chart data keys:', Object.keys(chartData));

    } catch (err) {
        console.error('Test failed:', err.message);
        await page.screenshot({ path: path.join(__dirname, 'screenshots', 'test-delivery-error.png') });
    } finally {
        await browser.close();
    }
})();
