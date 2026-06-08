const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await context.newPage();

    const consoleLogs = [];
    page.on('console', msg => {
        const text = msg.text();
        if (text.includes('401') || text.includes('Unauthorized') || text.includes('TypeError')) {
            consoleLogs.push({ type: msg.type(), text: text.substring(0, 200) });
        }
    });

    try {
        await page.goto('http://localhost:3004/login', { waitUntil: 'networkidle' });
        await page.fill('input[type="text"], input[name="username"], #username', 'admin');
        await page.fill('input[type="password"], input[name="password"], #password', '123456');
        await page.click('button[type="submit"]');
        await page.waitForURL('http://localhost:3004/', { timeout: 10000 });
        await page.waitForTimeout(3000);

        console.log('Console errors found:', consoleLogs.length);
        consoleLogs.forEach((log, i) => {
            console.log(`  ${i + 1}. [${log.type}] ${log.text}`);
        });

        if (consoleLogs.length === 0) {
            console.log('✅ No 401 or TypeError errors in console!');
        }
    } catch (err) {
        console.error('Test failed:', err.message);
    } finally {
        await browser.close();
    }
})();
