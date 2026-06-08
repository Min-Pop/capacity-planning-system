#!/usr/bin/env node
/**
 * 最终完整测试
 */

const { chromium } = require('playwright-core');
const fs = require('fs');
const http = require('http');

const BASE_URL = 'http://localhost:3004';
const SCREENSHOT_DIR = './final-test-screenshots';

if (!fs.existsSync(SCREENSHOT_DIR)) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function request(url) {
    return new Promise((resolve) => {
        http.get(url, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, data }));
        }).on('error', () => resolve({ status: 0 }));
    });
}

async function test() {
    console.log('='.repeat(70));
    console.log('最终功能测试');
    console.log('='.repeat(70));
    
    // 1. API测试
    console.log('\n--- 1. API测试 ---');
    const health = await request(`${BASE_URL}/health`);
    console.log(`健康检查: ${health.status === 200 ? '✅' : '❌'} ${health.status}`);
    
    const jsFile = await request(`${BASE_URL}/assets/index-AgmfLCep.js`);
    const jsOK = jsFile.status === 200 && jsFile.headers['content-type']?.includes('javascript');
    console.log(`JS文件: ${jsOK ? '✅' : '❌'} ${jsFile.status} (${jsFile.headers['content-type']})`);
    
    // 2. 浏览器测试
    console.log('\n--- 2. 浏览器测试 ---');
    
    let browser;
    try {
        browser = await chromium.launch({
            executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
            headless: true
        });
        
        const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
        const page = await context.newPage();
        
        // 捕获控制台
        const errors = [];
        page.on('console', msg => {
            if (msg.type() === 'error') {
                errors.push(msg.text());
            }
        });
        
        // 访问首页
        await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 30000 });
        await page.waitForTimeout(3000);
        await page.screenshot({ path: `${SCREENSHOT_DIR}/01-home.png` });
        
        const homeText = await page.textContent('body');
        console.log(`首页内容长度: ${homeText.length}`);
        console.log(`首页控制台错误: ${errors.length}`);
        
        // 访问登录页
        await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
        await page.waitForTimeout(3000);
        await page.screenshot({ path: `${SCREENSHOT_DIR}/02-login.png` });
        
        const inputs = await page.$$('input');
        const buttons = await page.$$('button');
        console.log(`登录页输入框: ${inputs.length}`);
        console.log(`登录页按钮: ${buttons.length}`);
        
        // 尝试登录
        if (inputs.length >= 2 && buttons.length > 0) {
            await inputs[0].fill('admin');
            await inputs[1].fill('admin123');
            await buttons[0].click();
            await page.waitForTimeout(5000);
            await page.screenshot({ path: `${SCREENSHOT_DIR}/03-after-login.png` });
            console.log(`登录后URL: ${page.url()}`);
        }
        
        // 测试其他页面
        const pages = ['projects', 'import', 'machine-types', 'manpower-config', 'weekly-report'];
        for (let i = 0; i < pages.length; i++) {
            await page.goto(`${BASE_URL}/${pages[i]}`);
            await page.waitForTimeout(2000);
            await page.screenshot({ path: `${SCREENSHOT_DIR}/04-${pages[i]}.png` });
        }
        
        await context.close();
        
        console.log('\n✅ 浏览器测试完成');
        console.log(`截图保存在: ${SCREENSHOT_DIR}`);
        
    } catch (e) {
        console.error('❌ 测试失败:', e.message);
    } finally {
        if (browser) await browser.close();
    }
    
    console.log('\n' + '='.repeat(70));
    console.log('测试完成');
    console.log('='.repeat(70));
}

test();
