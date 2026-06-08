const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();
  
  // 监听控制台消息
  const errors = [];
  page.on('console', msg => {
    const type = msg.type();
    const text = msg.text();
    if (type === 'error' || type === 'warning') {
      errors.push({ type, text });
      console.log(`[${type.toUpperCase()}] ${text}`);
    }
  });
  
  page.on('pageerror', err => {
    errors.push({ type: 'pageerror', text: err.message });
    console.log(`[PAGE ERROR] ${err.message}`);
  });
  
  try {
    // 访问登录页面
    await page.goto('http://localhost:3004/login', { waitUntil: 'networkidle', timeout: 30000 });
    
    // 登录 - 使用正确的用户名
    await page.fill('input[type="text"]', 'admin');  // 用户名是 admin
    await page.fill('input[type="password"]', '123456');
    
    // 点击登录按钮并等待响应
    const [response] = await Promise.all([
      page.waitForResponse(resp => resp.url().includes('/api/auth/login'), { timeout: 10000 }),
      page.click('button[type="submit"]')
    ]);
    
    const status = response.status();
    const result = await response.json();
    console.log('登录响应:', status, JSON.stringify(result, null, 2));
    
    if (result.success) {
      console.log('登录成功!');
      // 等待跳转到首页
      await page.waitForURL('http://localhost:3004/', { timeout: 10000 });
      await page.waitForTimeout(3000);
      
      // 截图
      await page.screenshot({ path: 'dashboard-after-login.png', fullPage: true });
      console.log('截图已保存: dashboard-after-login.png');
    } else {
      console.log('登录失败:', result.message);
      await page.screenshot({ path: 'login-failed.png', fullPage: true });
    }
    
    // 输出错误统计
    if (errors.length > 0) {
      console.log('\n=== 控制台错误汇总 ===');
      errors.forEach((err, i) => console.log(`${i + 1}. [${err.type}] ${err.text.substring(0, 100)}...`));
    } else {
      console.log('\n✅ 控制台无报错');
    }
    
  } catch (e) {
    console.error('执行失败:', e.message);
    await page.screenshot({ path: 'error-screenshot.png', fullPage: true });
  }
  
  await browser.close();
})();
