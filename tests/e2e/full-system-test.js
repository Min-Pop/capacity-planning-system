/**
 * 产能规划系统 - 完整功能测试
 * 测试所有页面访问、API接口、登录流程
 */

const http = require('http');

// 配置
const BASE_URL = 'localhost';
const PORT = 3004;

// 测试结果
const results = {
  passed: 0,
  failed: 0,
  tests: []
};

// 测试辅助函数
function test(name, fn) {
  return new Promise(async (resolve) => {
    try {
      await fn();
      results.passed++;
      results.tests.push({ name, status: '✅ 通过' });
      console.log(`✅ ${name}`);
      resolve(true);
    } catch (error) {
      results.failed++;
      results.tests.push({ name, status: '❌ 失败', error: error.message });
      console.log(`❌ ${name}: ${error.message}`);
      resolve(false);
    }
  });
}

// HTTP请求辅助函数
function request(path, method = 'GET', body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: BASE_URL,
      port: PORT,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, data: parsed });
        } catch {
          resolve({ status: res.statusCode, data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// 测试套件
async function runTests() {
  console.log('========================================');
  console.log('产能规划系统 - 完整功能测试');
  console.log(`测试地址: http://${BASE_URL}:${PORT}`);
  console.log('========================================\n');

  // 1. 页面访问测试
  console.log('--- 页面访问测试 ---');
  
  await test('首页可访问', async () => {
    const res = await request('/');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
  });

  await test('登录页面可访问', async () => {
    const res = await request('/login');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
  });

  await test('看板页面可访问', async () => {
    const res = await request('/views/dashboard.html');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
  });

  await test('上传页面可访问', async () => {
    const res = await request('/upload');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
  });

  await test('配置页面可访问', async () => {
    const res = await request('/config');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
  });

  await test('报表页面可访问', async () => {
    const res = await request('/report');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
  });

  await test('人力配置页面可访问', async () => {
    const res = await request('/manpower-config');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
  });

  await test('机型配置页面可访问', async () => {
    const res = await request('/machine-types');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
  });

  await test('周报页面可访问', async () => {
    const res = await request('/weekly-report');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
  });

  // 2. 静态资源测试
  console.log('\n--- 静态资源测试 ---');

  await test('CSS样式文件可访问', async () => {
    const res = await request('/css/style.css');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
  });

  await test('API.js可访问', async () => {
    const res = await request('/js/api.js');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
  });

  await test('Auth.js可访问', async () => {
    const res = await request('/js/auth.js');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
  });

  // 3. API接口测试
  console.log('\n--- API接口测试 ---');

  await test('健康检查接口', async () => {
    const res = await request('/api/health');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
    if (!res.data.status) throw new Error('响应格式错误');
  });

  await test('用户登录 - 正确密码', async () => {
    const res = await request('/api/auth/login', 'POST', {
      username: 'admin-001',
      password: '123456'
    });
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
    if (!res.data.success) throw new Error('登录失败: ' + res.data.message);
    if (!res.data.token) throw new Error('没有返回token');
  });

  await test('用户登录 - 错误密码', async () => {
    const res = await request('/api/auth/login', 'POST', {
      username: 'admin',
      password: 'wrongpassword'
    });
    if (res.status !== 401) throw new Error('应该返回401');
  });

  await test('用户登录 - manager账号', async () => {
    const res = await request('/api/auth/login', 'POST', {
      username: 'manager-001',
      password: '123456'
    });
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
    if (!res.data.success) throw new Error('登录失败');
  });

  await test('用户登录 - user账号', async () => {
    const res = await request('/api/auth/login', 'POST', {
      username: 'user-001',
      password: '123456'
    });
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
    if (!res.data.success) throw new Error('登录失败');
  });

  await test('获取视图列表', async () => {
    const res = await request('/api/views');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
  });

  await test('获取项目列表', async () => {
    const res = await request('/api/projects');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
    if (!res.data.success) throw new Error('响应格式错误');
  });

  await test('获取机型列表', async () => {
    const res = await request('/api/machine-types');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
    if (!res.data.success) throw new Error('响应格式错误');
  });

  await test('阶段统计API', async () => {
    const res = await request('/api/stats/phase');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
  });

  await test('基地列表API', async () => {
    const res = await request('/api/stats/bases');
    if (res.status !== 200) throw new Error(`状态码: ${res.status}`);
  });

  // 4. 打印测试报告
  console.log('\n========================================');
  console.log('测试报告');
  console.log('========================================');
  console.log(`总计: ${results.passed + results.failed} 个测试`);
  console.log(`✅ 通过: ${results.passed}`);
  console.log(`❌ 失败: ${results.failed}`);
  console.log('========================================\n');

  // 失败详情
  if (results.failed > 0) {
    console.log('失败详情:');
    results.tests.filter(t => t.status.includes('失败')).forEach(t => {
      console.log(`  - ${t.name}: ${t.error}`);
    });
    console.log('');
  }

  // 最终结论
  if (results.failed === 0) {
    console.log('🎉 所有测试通过！系统功能正常。');
    console.log('\n访问地址:');
    console.log(`  首页: http://${BASE_URL}:${PORT}/`);
    console.log(`  登录: http://${BASE_URL}:${PORT}/login`);
    console.log(`  看板: http://${BASE_URL}:${PORT}/views/dashboard.html`);
    console.log('\n默认账号:');
    console.log('  管理员: admin / 123456');
    console.log('  经理: manager / 123456');
    console.log('  用户: user / 123456');
    process.exit(0);
  } else {
    console.log('⚠️ 部分测试失败，请检查系统配置。');
    process.exit(1);
  }
}

// 运行测试
runTests().catch(err => {
  console.error('测试执行错误:', err);
  process.exit(1);
});
