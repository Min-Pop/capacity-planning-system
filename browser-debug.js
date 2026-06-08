#!/usr/bin/env node
/**
 * 浏览器调试脚本
 */

const { chromium } = require('playwright-core');

async function debug() {
    console.log('启动浏览器...\n');
    
    const browser = await chromium.launch({
        executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        headless: true
    });
    
    const context = await browser.newContext();
    const page = await context.newPage();
    
    // 捕获所有日志
    const logs = [];
    page.on('console', msg => {
        logs.push({ type: msg.type(), text: msg.text() });
        console.log(`[${msg.type().toUpperCase()}] ${msg.text()}`);
    });
    
    page.on('pageerror', err => {
        console.log(`[ERROR] ${err.message}`);
        logs.push({ type: 'error', text: err.message });
    });
    
    console.log('访问登录页面...\n');
    await page.goto('http://localhost:3004/login', { timeout: 30000 });
    await page.waitForTimeout(5000);
    
    // 获取页面信息
    console.log('\n--- 页面信息 ---');
    const html = await page.content();
    console.log('HTML长度:', html.length);
    
    const title = await page.title();
    console.log('页面标题:', title);
    
    // 检查root元素
    const rootContent = await page.evaluate(() => {
        const root = document.getElementById('root');
        return root ? root.innerHTML : 'root not found';
    });
    console.log('Root内容长度:', rootContent.length);
    console.log('Root内容预览:', rootContent.substring(0, 200));
    
    // 检查所有元素
    const allElements = await page.evaluate(() => {
        return document.querySelectorAll('*').length;
    });
    console.log('总元素数:', allElements);
    
    // 检查input和button
    const inputs = await page.locator('input').count();
    const buttons = await page.locator('button').count();
    console.log('输入框:', inputs);
    console.log('按钮:', buttons);
    
    // 截图
    await page.screenshot({ path: 'browser-debug.png', fullPage: true });
    console.log('\n截图: browser-debug.png');
    
    // 汇总
    console.log('\n--- 汇总 ---');
    console.log('控制台日志:', logs.length);
    logs.forEach((log, i) => {
        if (log.type === 'error') {
            console.log(`  ${i+1}. [ERROR] ${log.text.substring(0, 100)}`);
        }
    });
    
    await browser.close();
    console.log('\n完成');
}

debug().catch(e => {
    console.error('错误:', e.message);
    process.exit(1);
});
