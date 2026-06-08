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

        // 深度诊断
        const debugInfo = await page.evaluate(() => {
            // 1. 检查 echarts 全局对象
            const echartsGlobal = typeof echarts !== 'undefined' ? 'available' : 'not found';
            
            // 2. 检查所有 canvas 元素
            const allCanvas = document.querySelectorAll('canvas');
            const canvasInfo = Array.from(allCanvas).map(c => ({
                width: c.width,
                height: c.height,
                parentClass: c.parentElement?.className?.substring(0, 50),
                style: c.style.cssText
            }));

            // 3. 检查图表卡片内的特定容器
            const chartCards = document.querySelectorAll('[class*="ChartCard"]');
            const cardInfo = Array.from(chartCards).map(card => {
                const titleEl = card.querySelector('h3');
                const title = titleEl ? titleEl.textContent : 'unknown';
                const innerDivs = card.querySelectorAll('div');
                // 找到最内层的 div（应该是 chartRef）
                const deepest = innerDivs[innerDivs.length - 1];
                return {
                    title,
                    cardHeight: card.offsetHeight,
                    cardWidth: card.offsetWidth,
                    deepestDivHeight: deepest ? deepest.offsetHeight : 0,
                    deepestDivWidth: deepest ? deepest.offsetWidth : 0,
                    deepestDivHTML: deepest ? deepest.outerHTML.substring(0, 200) : 'none',
                    hasCanvas: card.querySelectorAll('canvas').length > 0
                };
            });

            // 4. 检查 react-grid-layout 的 item 样式
            const gridItems = document.querySelectorAll('.react-grid-item');
            const gridInfo = Array.from(gridItems).slice(0, 2).map(item => ({
                style: item.style.cssText,
                childHeight: item.firstElementChild?.offsetHeight,
                childWidth: item.firstElementChild?.offsetWidth
            }));

            return { echartsGlobal, canvasCount: allCanvas.length, canvasInfo, cardInfo, gridInfo };
        });

        console.log('=== ECharts Status ===');
        console.log('echarts global:', debugInfo.echartsGlobal);
        console.log('canvas count:', debugInfo.canvasCount);
        console.log('\\n=== Canvas Details ===');
        debugInfo.canvasInfo.forEach((c, i) => console.log(`  ${i}: ${JSON.stringify(c)}`));
        console.log('\\n=== Chart Cards ===');
        debugInfo.cardInfo.forEach((c, i) => console.log(`  ${i}: ${JSON.stringify(c)}`));
        console.log('\\n=== Grid Items ===');
        debugInfo.gridInfo.forEach((g, i) => console.log(`  ${i}: ${JSON.stringify(g)}`));

    } catch (err) {
        console.error('Test failed:', err.message);
    } finally {
        await browser.close();
    }
})();
