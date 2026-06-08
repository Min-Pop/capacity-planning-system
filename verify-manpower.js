const { chromium } = require('playwright');

async function verify() {
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    
    page.on('console', msg => console.log('CONSOLE:', msg.type(), msg.text()));
    page.on('pageerror', err => console.log('PAGEERROR:', err.message));
    
    await page.goto('http://localhost:3004/login', { waitUntil: 'networkidle' });
    await page.fill('input[type="text"]', 'admin');
    await page.fill('input[type="password"]', '123456');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    await page.goto('http://localhost:3004/manpower', { waitUntil: 'networkidle' });
    await page.waitForTimeout(4000);
    
    const info = await page.evaluate(() => ({
        bodyText: document.body.innerText.substring(0, 400),
        statCards: document.querySelectorAll('.StatCard, [class*="StatCard"]').length,
        tables: document.querySelectorAll('table').length,
        editButton: Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('编辑'))?.textContent
    }));
    console.log('Page info:', JSON.stringify(info, null, 2));
    
    await page.screenshot({ path: 'manpower-verify.png', fullPage: false });
    console.log('Screenshot saved: manpower-verify.png');
    
    await browser.close();
}

verify();
