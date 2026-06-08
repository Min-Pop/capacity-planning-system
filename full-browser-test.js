#!/usr/bin/env node
/**
 * 完整浏览器功能测试
 */

const { chromium } = require('playwright-core');
const fs = require('fs');

const BASE_URL = 'http://localhost:3004';
const SCREENSHOT_DIR = './full-test-screenshots';

if (!fs.existsSync(SCREENSHOT_DIR)) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function test() {
    console.log('='.repeat(60));
    console.log('完整功能测试');
    console.log('='.repeat(60));
    
    const browser = await chromium.launch({
        executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        headless: true
    });
    
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    
    const results = [];
    
    // 捕获错误
    page.on('console', msg => {
        if (msg.type() === 'error') {
            console.log(`[ERROR] ${msg.text()}`);
        }
    });
    
    // 1. 测试登录页面
    console.log('\n--- 1. 登录页面 ---');
    await page.goto(`${BASE_URL}/login`, { timeout: 30000 });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/01-login.png` });
    
    const inputs = await page.locator('input').count();
    const buttons = await page.locator('button').count();
    console.log(`✓ 输入框: ${inputs}, 按钮: ${buttons}`);
    results.push({ test: '登录页面', status: inputs > 0 ? 'PASS' : 'FAIL' });
    
    // 2. 执行登录
    console.log('\n--- 2. 执行登录 ---');
    await page.fill('input[type="text"]', 'admin');
    await page.fill('input[type="password"]', 'admin123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(5000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/02-dashboard.png`, fullPage: true });
    
    const currentUrl = page.url();
    const loggedIn = !currentUrl.includes('login');
    console.log(`✓ 登录${loggedIn ? '成功' : '失败'}: ${currentUrl}`);
    results.push({ test: '登录功能', status: loggedIn ? 'PASS' : 'FAIL' });
    
    // 3. 测试各页面
    const pages = [
        { name: '看板', path: '/' },
        { name: '项目列表', path: '/projects' },
        { name: '数据导入', path: '/import' },
        { name: '机型配置', path: '/machine-types' },
        { name: '人力配置', path: '/manpower-config' },
        { name: '周报系统', path: '/weekly-report' },
    ];
    
    for (let i = 0; i < pages.length; i++) {
        const p = pages[i];
        console.log(`\n--- ${3+i}. ${p.name} ---`);
        await page.goto(`${BASE_URL}${p.path}`);
        await page.waitForTimeout(3000);
        await page.screenshot({ path: `${SCREENSHOT_DIR}/${3+i}-${p.name.replace(/\s+/g, '-')}.png`, fullPage: true });
        
        const elements = await page.locator('*').count();
        console.log(`✓ 页面元素数: ${elements}`);
        results.push({ test: p.name, status: elements > 10 ? 'PASS' : 'WARN' });
    }
    
    await browser.close();
    
    // 输出报告
    console.log('\n' + '='.repeat(60));
    console.log('测试报告');
    console.log('='.repeat(60));
    
    const passed = results.filter(r => r.status === 'PASS').length;
    const failed = results.filter(r => r.status === 'FAIL').length;
    const warnings = results.filter(r => r.status === 'WARN').length;
    
    console.log(`通过: ${passed} ✅`);
    console.log(`警告: ${warnings} ⚠️`);
    console.log(`失败: ${failed} ❌`);
    console.log(`\n截图保存在: ${SCREENSHOT_DIR}`);
    
    return failed === 0;
}

test().then(success => {
    process.exit(success ? 0 : 1);
}).catch(e => {
    console.error('测试失败:', e.message);
    process.exit(1);
});
