const { chromium } = require('playwright');
const path = require('path');

(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await context.newPage();

    try {
        // 1. 登录
        console.log('1. 访问登录页...');
        await page.goto('http://localhost:3004/login', { waitUntil: 'networkidle' });
        
        await page.fill('input[type="text"], input[name="username"], #username', 'admin');
        await page.fill('input[type="password"], input[name="password"], #password', '123456');
        await page.click('button[type="submit"]');
        
        await page.waitForURL('http://localhost:3004/', { timeout: 10000 });
        console.log('2. 登录成功，到达 Dashboard');
        
        // 等待页面加载完成
        await page.waitForTimeout(3000);
        
        // 3. 截图验证
        const screenshotPath = path.join(__dirname, 'screenshots', 'test-space-analysis.png');
        await page.screenshot({ path: screenshotPath, fullPage: true });
        console.log('3. 截图已保存:', screenshotPath);
        
        // 4. 检查控制台是否有错误
        const logs = await page.evaluate(() => {
            return window._consoleErrors || [];
        });
        
        // 也检查是否有 SpaceAnalysisTables 相关错误（通过页面内容）
        const pageContent = await page.content();
        const hasSpaceError = pageContent.includes('t.filter is not a function') || 
                              pageContent.includes('SpaceAnalysisTables');
        
        console.log('4. 页面内容检查:');
        console.log('   - 是否包含"厂房空间":', pageContent.includes('厂房空间'));
        console.log('   - 是否包含"设备数量":', pageContent.includes('设备数量'));
        console.log('   - 是否包含崩溃错误:', hasSpaceError);
        
    } catch (err) {
        console.error('测试失败:', err.message);
        await page.screenshot({ path: path.join(__dirname, 'screenshots', 'test-space-error.png') });
    } finally {
        await browser.close();
    }
})();
