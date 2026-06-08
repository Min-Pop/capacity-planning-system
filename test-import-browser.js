const { chromium } = require('playwright');
const path = require('path');

(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    try {
        // 1. 登录
        console.log('Navigating to login...');
        await page.goto('http://localhost:3004/login');
        await page.fill('input[type="text"]', 'admin');
        await page.fill('input[type="password"]', '123456');
        await page.click('button[type="submit"]');
        await page.waitForURL('http://localhost:3004/', { timeout: 10000 });
        console.log('Logged in');

        // 2. 进入导入页面
        console.log('Navigating to import...');
        await page.goto('http://localhost:3004/import');
        await page.waitForTimeout(2000);
        await page.screenshot({ path: 'screenshots/import-page-start.png', fullPage: false });
        console.log('Screenshot: import-page-start.png');

        // 3. 选择文件
        const filePath = path.resolve(__dirname, 'tests/fixtures/每周二：更新各项目内（外）交付计划0402.xlsx');
        console.log('Uploading file:', filePath);
        const fileInput = await page.locator('input[type="file"]');
        await fileInput.setInputFiles(filePath);
        await page.waitForTimeout(1000);
        await page.screenshot({ path: 'screenshots/import-file-selected.png', fullPage: false });
        console.log('Screenshot: import-file-selected.png');

        // 4. 点击分析文件
        console.log('Clicking analyze button...');
        const analyzeBtn = page.locator('button:has-text("分析文件")');
        await analyzeBtn.click();

        // 5. 等待结果（最多15秒）
        console.log('Waiting for analysis result...');
        await page.waitForTimeout(5000);
        await page.screenshot({ path: 'screenshots/import-analysis-result.png', fullPage: true });
        console.log('Screenshot: import-analysis-result.png');

        // 6. 检查数据
        const projectCount = await page.locator('.glass-card:has-text("项目总数") p.text-2xl').textContent().catch(() => 'N/A');
        const internalCount = await page.locator('.glass-card:has-text("对内交付计划") p.text-2xl').textContent().catch(() => 'N/A');
        const externalCount = await page.locator('.glass-card:has-text("对外交付计划") p.text-2xl').textContent().catch(() => 'N/A');

        console.log('\n=== Analysis Result ===');
        console.log('Project total:', projectCount?.trim());
        console.log('Internal:', internalCount?.trim());
        console.log('External:', externalCount?.trim());

    } catch (err) {
        console.error('Test failed:', err.message);
        await page.screenshot({ path: 'screenshots/import-error.png', fullPage: true });
    } finally {
        await page.waitForTimeout(3000);
        await browser.close();
    }
})();
