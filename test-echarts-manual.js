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

        // 手动测试 echarts
        const result = await page.evaluate(async () => {
            // 方法1: 尝试动态导入
            try {
                const mod = await import('echarts');
                const hasInit = typeof mod.init === 'function';
                const hasDefaultInit = typeof mod.default?.init === 'function';
                return { method: 'dynamic import', hasInit, hasDefaultInit, keys: Object.keys(mod).slice(0, 10) };
            } catch (e) {
                return { method: 'dynamic import', error: e.message };
            }
        });

        console.log('ECharts import test:', JSON.stringify(result, null, 2));

        // 创建一个测试 div 并手动初始化 echarts
        const manualTest = await page.evaluate(async () => {
            const div = document.createElement('div');
            div.style.width = '400px';
            div.style.height = '300px';
            div.style.position = 'fixed';
            div.style.top = '100px';
            div.style.left = '100px';
            div.style.zIndex = '9999';
            div.style.background = '#1a1a2e';
            document.body.appendChild(div);

            try {
                const mod = await import('echarts');
                const echarts = mod.init ? mod : mod.default;
                const chart = echarts.init(div, 'dark');
                chart.setOption({
                    series: [{ type: 'pie', data: [{ name: 'A', value: 10 }, { name: 'B', value: 20 }] }]
                });
                return { success: true, canvasCount: div.querySelectorAll('canvas').length };
            } catch (e) {
                return { success: false, error: e.message };
            }
        });

        console.log('Manual echarts test:', JSON.stringify(manualTest, null, 2));

        await page.screenshot({ path: 'screenshots/test-echarts-manual.png' });

    } catch (err) {
        console.error('Test failed:', err.message);
    } finally {
        await browser.close();
    }
})();
