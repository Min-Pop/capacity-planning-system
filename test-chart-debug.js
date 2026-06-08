const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await context.newPage();

    try {
        await page.goto('http://localhost:3004/login', { waitUntil: 'networkidle' });
        await page.fill('input[type="text"], input[name="username"], #username', 'admin');
        await page.fill('input[type="password"], input[name="password"], #password', '123456');
        await page.click('button[type="submit"]');
        await page.waitForURL('http://localhost:3004/', { timeout: 10000 });
        await page.waitForTimeout(2000);

        // 切换到交付风险视图
        const deliveryTab = await page.locator('text=交付风险').first();
        if (await deliveryTab.isVisible()) await deliveryTab.click();
        await page.waitForTimeout(3000);

        // 检查图表容器
        const debugInfo = await page.evaluate(() => {
            const cards = document.querySelectorAll('[class*="ChartCard"]');
            const results = [];
            document.querySelectorAll('div').forEach(div => {
                if (div.textContent.includes('机型分布') || div.textContent.includes('客户分布')) {
                    const canvas = div.querySelector('canvas');
                    const svg = div.querySelector('svg');
                    const parent = div.closest('[class*="glass-card"]');
                    results.push({
                        text: div.textContent.substring(0, 50),
                        hasCanvas: !!canvas,
                        hasSvg: !!svg,
                        containerHeight: parent ? parent.offsetHeight : null,
                        containerWidth: parent ? parent.offsetWidth : null,
                        selfHeight: div.offsetHeight,
                        selfWidth: div.offsetWidth
                    });
                }
            });
            return results;
        });

        console.log('Chart debug info:', JSON.stringify(debugInfo, null, 2));

        // 截图
        await page.screenshot({ path: 'screenshots/test-chart-debug.png', fullPage: true });
    } catch (err) {
        console.error('Test failed:', err.message);
    } finally {
        await browser.close();
    }
})();
