const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await context.newPage();

    const logs = [];
    page.on('console', msg => logs.push(msg.text()));

    try {
        await page.goto('http://localhost:3004/login', { waitUntil: 'networkidle' });
        await page.fill('input[type="text"], input[name="username"], #username', 'admin');
        await page.fill('input[type="password"], input[name="password"], #password', '123456');
        await page.click('button[type="submit"]');
        await page.waitForURL('http://localhost:3004/', { timeout: 10000 });
        await page.waitForTimeout(2000);

        // 检查当前视图 charts
        const before = await page.evaluate(() => {
            const grid = document.querySelector('[class*="DashboardGrid"]') || document.querySelector('.layout');
            const cards = document.querySelectorAll('[class*="ChartCard"]');
            return { gridFound: !!grid, cardCount: cards.length };
        });
        console.log('Before switch:', before);

        // 切换到交付风险
        const deliveryTab = await page.locator('text=交付风险').first();
        if (await deliveryTab.isVisible()) {
            await deliveryTab.click();
            console.log('Clicked 交付风险');
        }
        await page.waitForTimeout(5000);

        // 检查切换后
        const after = await page.evaluate(() => {
            const grid = document.querySelector('[class*="DashboardGrid"]') || document.querySelector('.layout');
            const cards = document.querySelectorAll('[class*="ChartCard"]');
            const titles = Array.from(document.querySelectorAll('h3')).map(h => h.textContent);
            return { gridFound: !!grid, cardCount: cards.length, titles };
        });
        console.log('After switch:', after);

        console.log('\\nAll logs:');
        logs.filter(l => l.includes('Loaded data') || l.includes('chart-del')).forEach(l => console.log('  ' + l));

        await page.screenshot({ path: 'screenshots/test-view-switch.png', fullPage: true });

    } catch (err) {
        console.error('Test failed:', err.message);
    } finally {
        await browser.close();
    }
})();
