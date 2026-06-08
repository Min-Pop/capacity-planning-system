/**
 * 安全漏洞修复脚本
 * 在解密环境中运行: node fix_security_issues.js
 */

const fs = require('fs');
const path = require('path');

console.log('=== 开始修复安全漏洞 ===\n');

// 1. 检查并设置 JWT_SECRET 环境变量
console.log('[1] 检查 JWT_SECRET 环境变量...');
if (!process.env.JWT_SECRET) {
    console.log('  ! 未设置 JWT_SECRET');
    console.log('  生成随机密钥...');
    const crypto = require('crypto');
    const secret = crypto.randomBytes(64).toString('hex');
    console.log(`  建议密钥: ${secret}`);
    console.log('  请设置环境变量: set JWT_SECRET=' + secret);
} else {
    console.log('  ✓ JWT_SECRET 已设置');
}

// 2. 检查 bcrypt 是否安装
console.log('\n[2] 检查 bcrypt 安装...');
try {
    require('bcrypt');
    console.log('  ✓ bcrypt 已安装');
} catch (e) {
    console.log('  ! bcrypt 未安装');
    console.log('  请运行: npm install bcrypt --save');
    process.exit(1);
}

// 3. 检查密码模块是否正确
console.log('\n[3] 检查密码模块...');
const passwordModule = require('./src/services/auth/password.js');
if (passwordModule.verifyPassword.toString().includes('bcrypt')) {
    console.log('  ✓ 密码模块已使用 bcrypt');
} else {
    console.log('  ! 密码模块未更新，请检查 src/services/auth/password.js');
}

// 4. 检查需要添加鉴权的路由
console.log('\n[4] 检查路由鉴权...');
const routesDir = './src/routes';
const files = fs.readdirSync(routesDir).filter(f => f.endsWith('.js'));

let missingAuth = [];
files.forEach(file => {
    const content = fs.readFileSync(path.join(routesDir, file), 'utf8');
    const hasRouter = content.includes('router.');
    const hasAuth = content.includes('authMiddleware') || content.includes('adminMiddleware');
    
    if (hasRouter && !hasAuth && file !== 'api.js') {
        missingAuth.push(file);
    }
});

if (missingAuth.length > 0) {
    console.log(`  ! 以下路由缺少鉴权: ${missingAuth.join(', ')}`);
} else {
    console.log('  ✓ 所有路由都有鉴权');
}

console.log('\n=== 检查完成 ===');
console.log('\n下一步操作:');
console.log('1. 设置环境变量 JWT_SECRET');
console.log('2. 重新启动服务');
console.log('3. 测试登录功能');
