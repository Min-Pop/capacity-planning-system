require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fileUpload = require('express-fileupload');

const { securityHeaders, rateLimiter } = require('./middleware/security');
const { globalErrorHandler, notFoundHandler } = require('./middleware/errorHandler');
const { performanceMonitoring, healthCheck } = require('./middleware/monitoring');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');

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

// 文件上传中间件
app.use(fileUpload({
    createParentPath: true,
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
    abortOnLimit: true,
    responseOnLimit: '文件大小超过限制 (最大50MB)'
}));

// 性能监控
app.use(performanceMonitoring);

// Swagger API 文档
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// 健康检查 - 放在静态文件之前
app.get('/health', healthCheck);

// API 路由 - 放在静态文件之前
app.use('/api', require('./routes/api'));

// 静态文件 - React前端
app.use(express.static(path.join(__dirname, '../public/dist')));

// 404 处理（优先让 API 未命中返回 JSON 404）
app.use('/api', notFoundHandler);

// 支持 React Router 的客户端路由，仅处理非 API 页面请求
app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
        return next();
    }
    res.sendFile(path.join(__dirname, '../public/dist/index.html'));
});

// 通用 404 处理
app.use(notFoundHandler);

// 全局错误处理
app.use(globalErrorHandler);

// 启动服务器 (只在直接运行时启动，测试时不启动)
if (require.main === module) {
    app.listen(PORT, () => {
        console.log('✓ 服务器运行在端口 ' + PORT);
        console.log('  地址: http://localhost:' + PORT);
        console.log('  API文档: http://localhost:' + PORT + '/api-docs');
        console.log('  环境: ' + (process.env.NODE_ENV || 'development'));
    });
}

module.exports = app;
