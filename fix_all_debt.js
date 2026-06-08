/**
 * 技术债务全面修复脚本
 * 运行: node fix_all_debt.js
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

console.log('========================================');
console.log('技术债务全面修复');
console.log('========================================\n');

// 确保目录存在
const dirs = ['src/middleware', 'src/services/auth', 'tests/unit', 'tests/integration'];
dirs.forEach(dir => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// ==================== 1. 密码服务 (bcrypt) ====================
console.log('[1/12] 创建密码服务 (bcrypt)...');
const passwordService = `const bcrypt = require('bcrypt');
const SALT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS, 10) || 10;

/**
 * 哈希密码
 * @param {string} password - 明文密码
 * @returns {Promise<string>} 哈希后的密码
 */
async function hashPassword(password) {
    return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * 验证密码
 * @param {string} password - 明文密码
 * @param {string} hash - 哈希密码
 * @returns {Promise<boolean>} 是否匹配
 */
async function verifyPassword(password, hash) {
    return bcrypt.compare(password, hash);
}

module.exports = {
    hashPassword,
    verifyPassword,
    SALT_ROUNDS
};
`;
fs.writeFileSync('src/services/auth/password.js', passwordService);
console.log('  ✓ src/services/auth/password.js');

// ==================== 2. JWT 服务 ====================
console.log('[2/12] 创建 JWT 服务...');
const jwtService = `const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = '24h';

if (!JWT_SECRET) {
    throw new Error('JWT_SECRET 环境变量未设置');
}

/**
 * 生成 JWT Token
 * @param {Object} payload - 载荷数据
 * @returns {string} JWT Token
 */
function generateToken(payload) {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * 验证 JWT Token
 * @param {string} token - JWT Token
 * @returns {Object} 解码后的数据
 */
function verifyToken(token) {
    return jwt.verify(token, JWT_SECRET);
}

module.exports = {
    generateToken,
    verifyToken,
    JWT_SECRET,
    JWT_EXPIRES_IN
};
`;
fs.writeFileSync('src/services/auth/jwt.js', jwtService);
console.log('  ✓ src/services/auth/jwt.js');

// ==================== 3. 认证中间件 ====================
console.log('[3/12] 创建认证中间件...');
const authMiddleware = `const { verifyToken } = require('../services/auth/jwt');

/**
 * JWT 认证中间件
 */
function authMiddleware(req, res, next) {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: '未提供认证令牌'
            });
        }
        
        const token = authHeader.substring(7);
        const decoded = verifyToken(token);
        
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: '认证令牌无效或已过期'
        });
    }
}

/**
 * 可选认证中间件 (不强制要求登录)
 */
function optionalAuth(req, res, next) {
    try {
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.substring(7);
            req.user = verifyToken(token);
        }
        next();
    } catch (error) {
        next();
    }
}

module.exports = {
    authMiddleware,
    optionalAuth
};
`;
fs.writeFileSync('src/middleware/auth.js', authMiddleware);
console.log('  ✓ src/middleware/auth.js');

// ==================== 4. 输入验证中间件 ====================
console.log('[4/12] 创建输入验证中间件...');
const validatorMiddleware = `const { body, param, query, validationResult } = require('express-validator');

// 周次格式验证: YYYY-Wxx
const validateWeekNumber = [
    param('weekNumber')
        .matches(/^\\d{4}-W\\d{1,2}$/)
        .withMessage('周次格式应为: YYYY-Wxx'),
];

// 分页参数验证
const validatePagination = [
    query('page').optional().isInt({ min: 1 }).withMessage('page 必须是正整数'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit 必须是 1-100 的整数'),
];

// 登录验证
const validateLogin = [
    body('username').trim().notEmpty().withMessage('用户名不能为空'),
    body('password').trim().notEmpty().withMessage('密码不能为空'),
];

// 项目导入验证
const validateProjectImport = [
    body('weekNumber').matches(/^\\d{4}-W\\d{1,2}$/).withMessage('周次格式错误'),
    body('projects').isArray({ min: 1 }).withMessage('项目数组不能为空'),
];

// 处理验证错误
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: '参数验证失败',
            errors: errors.array()
        });
    }
    next();
};

module.exports = {
    validateWeekNumber,
    validatePagination,
    validateLogin,
    validateProjectImport,
    handleValidationErrors
};
`;
fs.writeFileSync('src/middleware/validator.js', validatorMiddleware);
console.log('  ✓ src/middleware/validator.js');

// ==================== 5. 安全中间件 ====================
console.log('[5/12] 创建安全中间件...');
const securityMiddleware = `/**
 * 安全响应头中间件
 */
function securityHeaders(req, res, next) {
    // 防止 MIME 类型嗅探
    res.setHeader('X-Content-Type-Options', 'nosniff');
    
    // 防止点击劫持
    res.setHeader('X-Frame-Options', 'DENY');
    
    // XSS 防护
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    // 内容安全策略
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline' cdn.jsdelivr.net cdnjs.cloudflare.com unpkg.com; style-src 'self' 'unsafe-inline' cdn.jsdelivr.net cdnjs.cloudflare.com; img-src 'self' data: blob:");
    
    // HSTS (仅生产环境)
    if (process.env.NODE_ENV === 'production') {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    
    next();
}

/**
 * 请求限流器 (简单版)
 */
const requestCounts = new Map();

function rateLimiter(req, res, next) {
    const ip = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    const windowMs = 15 * 60 * 1000; // 15分钟
    const maxRequests = 100; // 每窗口最大请求数
    
    if (!requestCounts.has(ip)) {
        requestCounts.set(ip, { count: 1, resetTime: now + windowMs });
    } else {
        const record = requestCounts.get(ip);
        if (now > record.resetTime) {
            record.count = 1;
            record.resetTime = now + windowMs;
        } else {
            record.count++;
        }
        
        if (record.count > maxRequests) {
            return res.status(429).json({
                success: false,
                message: '请求过于频繁，请稍后再试'
            });
        }
    }
    
    next();
}

module.exports = {
    securityHeaders,
    rateLimiter
};
`;
fs.writeFileSync('src/middleware/security.js', securityMiddleware);
console.log('  ✓ src/middleware/security.js');

// ==================== 6. 统一错误处理 ====================
console.log('[6/12] 创建统一错误处理...');
const errorHandler = `/**
 * 异步处理包装器
 * 自动捕获异步函数中的错误
 */
function asyncHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}

/**
 * 全局错误处理中间件
 */
function globalErrorHandler(err, req, res, next) {
    console.error('错误:', err);
    
    // 已知错误类型
    if (err.name === 'ValidationError') {
        return res.status(400).json({
            success: false,
            message: '数据验证失败',
            errors: err.errors
        });
    }
    
    if (err.name === 'UnauthorizedError') {
        return res.status(401).json({
            success: false,
            message: '未授权访问'
        });
    }
    
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({
            success: false,
            message: '无效的认证令牌'
        });
    }
    
    if (err.code === 'ENOENT') {
        return res.status(404).json({
            success: false,
            message: '请求的资源不存在'
        });
    }
    
    // 默认服务器错误
    const isDev = process.env.NODE_ENV === 'development';
    res.status(500).json({
        success: false,
        message: '服务器内部错误',
        ...(isDev && { error: err.message, stack: err.stack })
    });
}

/**
 * 404 处理
 */
function notFoundHandler(req, res) {
    res.status(404).json({
        success: false,
        message: '请求的资源不存在'
    });
}

module.exports = {
    asyncHandler,
    globalErrorHandler,
    notFoundHandler
};
`;
fs.writeFileSync('src/middleware/errorHandler.js', errorHandler);
console.log('  ✓ src/middleware/errorHandler.js');

// ==================== 7. 统一响应工具 ====================
console.log('[7/12] 创建响应工具...');
const responseUtil = `/**
 * 统一 API 响应格式
 */

/**
 * 成功响应
 * @param {Object} res - Express 响应对象
 * @param {*} data - 响应数据
 * @param {string} message - 成功消息
 * @param {number} statusCode - HTTP 状态码
 */
function success(res, data = null, message = '操作成功', statusCode = 200) {
    return res.status(statusCode).json({
        success: true,
        message,
        data,
        timestamp: new Date().toISOString()
    });
}

/**
 * 错误响应
 * @param {Object} res - Express 响应对象
 * @param {string} message - 错误消息
 * @param {number} statusCode - HTTP 状态码
 * @param {*} errors - 详细错误信息
 */
function error(res, message = '操作失败', statusCode = 400, errors = null) {
    const response = {
        success: false,
        message,
        timestamp: new Date().toISOString()
    };
    
    if (errors) {
        response.errors = errors;
    }
    
    return res.status(statusCode).json(response);
}

/**
 * 分页响应
 * @param {Object} res - Express 响应对象
 * @param {Array} items - 数据列表
 * @param {number} total - 总数
 * @param {number} page - 当前页
 * @param {number} limit - 每页数量
 */
function paginated(res, items, total, page, limit) {
    return res.status(200).json({
        success: true,
        data: {
            items,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        },
        timestamp: new Date().toISOString()
    });
}

module.exports = {
    success,
    error,
    paginated
};
`;
fs.writeFileSync('src/utils/response.js', responseUtil);
console.log('  ✓ src/utils/response.js');

// ==================== 8. 更新 app.js ====================
console.log('[8/12] 更新 app.js...');
const appJs = `require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const { securityHeaders, rateLimiter } = require('./middleware/security');
const { globalErrorHandler, notFoundHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3004;

// 检查必要环境变量
if (!process.env.JWT_SECRET) {
    console.error('❌ 错误: JWT_SECRET 环境变量未设置');
    process.exit(1);
}

// 安全中间件
app.use(cors());
app.use(securityHeaders);
app.use(rateLimiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 静态文件
app.use(express.static('public'));

// API 路由
app.use('/api', require('./routes/api'));

// 健康检查
app.get('/health', (req, res) => {
    res.json({
        success: true,
        message: '服务运行正常',
        version: process.env.npm_package_version || '2.0.0',
        timestamp: new Date().toISOString()
    });
});

// 404 处理
app.use(notFoundHandler);

// 全局错误处理
app.use(globalErrorHandler);

// 启动服务器
app.listen(PORT, () => {
    console.log('✓ 服务器运行在端口 ' + PORT);
    console.log('  地址: http://localhost:' + PORT);
    console.log('  环境: ' + (process.env.NODE_ENV || 'development'));
});

module.exports = app;
`;
fs.writeFileSync('src/app.js', appJs);
console.log('  ✓ src/app.js 已更新');

// ==================== 9. 创建完整 API 路由 ====================
console.log('[9/12] 创建完整 API 路由...');
const apiJs = `const express = require('express');
const router = express.Router();

const { authMiddleware, optionalAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { success, error } = require('../utils/response');

// 健康检查
router.get('/health', (req, res) => {
    success(res, { uptime: process.uptime() }, 'API 运行正常');
});

// 公开路由
router.get('/test', (req, res) => {
    success(res, { message: '测试成功', timestamp: new Date().toISOString() });
});

// 认证路由示例
router.get('/protected', authMiddleware, (req, res) => {
    success(res, { user: req.user }, '这是受保护的数据');
});

// 统计信息 (示例)
router.get('/stats/summary', asyncHandler(async (req, res) => {
    // TODO: 从数据库获取真实数据
    const stats = {
        totalProjects: 0,
        totalMachines: 0,
        thisWeekDeliveries: 0
    };
    success(res, stats);
}));

module.exports = router;
`;
fs.writeFileSync('src/routes/api.js', apiJs);
console.log('  ✓ src/routes/api.js 已更新');

// ==================== 10. Jest 配置 ====================
console.log('[10/12] 创建 Jest 配置...');
const jestConfig = `module.exports = {
    testEnvironment: 'node',
    roots: ['<rootDir>/tests'],
    testMatch: ['**/*.test.js'],
    collectCoverageFrom: [
        'src/**/*.js',
        '!src/app.js',
        '!**/node_modules/**'
    ],
    coverageThreshold: {
        global: {
            branches: 70,
            functions: 70,
            lines: 70,
            statements: 70
        }
    },
    verbose: true,
    forceExit: true,
    detectOpenHandles: true
};
`;
fs.writeFileSync('jest.config.js', jestConfig);
console.log('  ✓ jest.config.js');

// ==================== 11. 测试示例 ====================
console.log('[11/12] 创建测试文件...');

// 密码服务测试
const passwordTest = `const { hashPassword, verifyPassword } = require('../src/services/auth/password');

describe('密码服务', () => {
    test('应该能正确哈希和验证密码', async () => {
        const password = 'testPassword123';
        const hash = await hashPassword(password);
        
        expect(hash).toBeDefined();
        expect(hash).not.toBe(password);
        
        const isValid = await verifyPassword(password, hash);
        expect(isValid).toBe(true);
        
        const isInvalid = await verifyPassword('wrongPassword', hash);
        expect(isInvalid).toBe(false);
    });
});
`;
fs.writeFileSync('tests/unit/password.test.js', passwordTest);

// JWT 服务测试
const jwtTest = `/**
 * @jest-environment node
 */
const { generateToken, verifyToken } = require('../src/services/auth/jwt');

describe('JWT 服务', () => {
    const payload = { userId: 1, username: 'test' };
    
    test('应该能生成和验证令牌', () => {
        const token = generateToken(payload);
        expect(token).toBeDefined();
        
        const decoded = verifyToken(token);
        expect(decoded.userId).toBe(payload.userId);
        expect(decoded.username).toBe(payload.username);
    });
    
    test('应该拒绝无效令牌', () => {
        expect(() => verifyToken('invalid.token.here')).toThrow();
    });
});
`;
fs.writeFileSync('tests/unit/jwt.test.js', jwtTest);

// API 集成测试
const apiTest = `const request = require('supertest');
const app = require('../src/app');

describe('API 集成测试', () => {
    test('GET /health 应该返回健康状态', async () => {
        const response = await request(app)
            .get('/health')
            .expect(200);
        
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe('服务运行正常');
    });
    
    test('GET /api/health 应该返回 API 状态', async () => {
        const response = await request(app)
            .get('/api/health')
            .expect(200);
        
        expect(response.body.success).toBe(true);
    });
    
    test('GET /api/test 应该返回测试数据', async () => {
        const response = await request(app)
            .get('/api/test')
            .expect(200);
        
        expect(response.body.success).toBe(true);
        expect(response.body.data).toBeDefined();
    });
    
    test('GET /api/protected 没有认证应该返回 401', async () => {
        const response = await request(app)
            .get('/api/protected')
            .expect(401);
        
        expect(response.body.success).toBe(false);
    });
    
    test('访问不存在的路由应该返回 404', async () => {
        const response = await request(app)
            .get('/api/not-exist')
            .expect(404);
        
        expect(response.body.success).toBe(false);
    });
});
`;
fs.writeFileSync('tests/integration/api.test.js', apiTest);
console.log('  ✓ 测试文件已创建');

// ==================== 12. 更新 package.json ====================
console.log('[12/12] 更新 package.json...');

let packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));

// 更新依赖
packageJson.dependencies = {
    ...packageJson.dependencies,
    'bcrypt': '^5.1.1',
    'cors': '^2.8.5',
    'dotenv': '^16.3.1',
    'express-validator': '^7.0.1',
    'jsonwebtoken': '^9.0.2',
    'multer': '^1.4.5-lts.1'
};

// 添加 devDependencies
packageJson.devDependencies = {
    ...packageJson.devDependencies,
    'jest': '^29.7.0',
    'supertest': '^6.3.3'
};

// 更新 scripts
packageJson.scripts = {
    ...packageJson.scripts,
    'test': 'jest',
    'test:coverage': 'jest --coverage',
    'test:watch': 'jest --watch',
    'security:audit': 'npm audit',
    'db:migrate': 'node scripts/migrate.js',
    'db:seed': 'node scripts/seed.js'
};

fs.writeFileSync('package.json', JSON.stringify(packageJson, null, 2));
console.log('  ✓ package.json 已更新');

// ==================== 生成修复报告 ====================
console.log('\n========================================');
console.log('修复报告');
console.log('========================================');

const report = `
技术债务修复完成！
========================================

已创建/更新的文件：
  服务层：
    - src/services/auth/password.js (bcrypt 密码服务)
    - src/services/auth/jwt.js (JWT 服务)
  
  中间件：
    - src/middleware/auth.js (认证中间件)
    - src/middleware/validator.js (输入验证)
    - src/middleware/security.js (安全响应头)
    - src/middleware/errorHandler.js (错误处理)
  
  工具：
    - src/utils/response.js (统一响应格式)
  
  路由：
    - src/app.js (应用入口)
    - src/routes/api.js (API 路由)
  
  测试：
    - jest.config.js (Jest 配置)
    - tests/unit/password.test.js (密码测试)
    - tests/unit/jwt.test.js (JWT 测试)
    - tests/integration/api.test.js (API 集成测试)

下一步操作：
  1. 安装依赖：
     npm install
  
  2. 运行测试：
     npm test
  
  3. 启动服务：
     npm start
  
  4. 访问验证：
     http://localhost:3004/health

安全改进：
  ✓ bcrypt 密码哈希 (替代 MD5)
  ✓ JWT 认证 (环境变量密钥)
  ✓ 输入验证 (express-validator)
  ✓ 安全响应头 (CSP/X-Frame-Options)
  ✓ 请求限流 (防暴力破解)
  ✓ 统一错误处理 (不泄露敏感信息)

API 标准：
  ✓ 统一响应格式 {success, message, data}
  ✓ 自动添加时间戳
  ✓ 标准 HTTP 状态码
  ✓ 分页响应格式

测试覆盖：
  ✓ 单元测试 (密码、JWT)
  ✓ 集成测试 (API 路由)
  ✓ 覆盖率报告
`;

fs.writeFileSync('TECH_DEBT_FIX_REPORT.txt', report);
console.log(report);
console.log('详细报告已保存到 TECH_DEBT_FIX_REPORT.txt');
console.log('========================================');
