const express = require('express');
const router = express.Router();

const { authMiddleware, optionalAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { success, error } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: API 健康检查
 *     tags: [系统]
 *     responses:
 *       200:
 *         description: 服务运行正常
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                 message:
 *                   type: string
 */
router.get('/health', (req, res) => {
    success(res, { uptime: process.uptime() }, 'API 运行正常');
});

// 测试路由
router.get('/test', (req, res) => {
    success(res, { message: '测试成功', timestamp: new Date().toISOString() });
});

// 认证路由示例
router.get('/protected', authMiddleware, (req, res) => {
    success(res, { user: req.user }, '这是受保护的数据');
});

// 统计信息
router.get('/stats/summary', asyncHandler(async (req, res) => {
    const stats = {
        totalProjects: 0,
        totalMachines: 0,
        thisWeekDeliveries: 0
    };
    success(res, stats);
}));

// 加载原有路由模块
try {
    // 上传相关路由
    const uploadRoutes = require('./upload');
    router.use('/upload', uploadRoutes);
    logger.info('✓ 上传路由已加载');
} catch (e) {
    logger.warn('⚠ 上传路由加载失败:', e.message);
}

try {
    // 实际格式上传路由
    const uploadRealRoutes = require('./upload-real');
    router.use('/upload-real', uploadRealRoutes);
    console.log('✓ 实际格式上传路由已加载');
} catch (e) {
    logger.warn('⚠ 实际格式上传路由加载失败:', e.message);
}

try {
    // 导入路由
    const importRoutes = require('./import');
    router.use('/import', importRoutes);
    console.log('✓ 导入路由已加载');
} catch (e) {
    logger.warn('⚠ 导入路由加载失败:', e.message);
}

try {
    // 统计路由
    const statsRoutes = require('./stats');
    router.use('/stats', statsRoutes);
    console.log('✓ 统计路由已加载');
} catch (e) {
    logger.warn('⚠ 统计路由加载失败:', e.message);
}

try {
    // 周数据路由 (前端使用 /week-data 路径)
    const weekImportRoutes = require('./api-week-import');
    router.use('/week-data', weekImportRoutes);
    console.log('✓ 周数据路由已加载');
} catch (e) {
    logger.warn('⚠ 周数据路由加载失败:', e.message);
}

try {
    // 图表路由
    const chartRoutes = require('./chart');
    router.use('/chart', chartRoutes);
    console.log('✓ 图表路由已加载');
} catch (e) {
    logger.warn('⚠ 图表路由加载失败:', e.message);
}

try {
    // 人力路由
    const manpowerRoutes = require('./manpower');
    router.use('/manpower', manpowerRoutes);
    console.log('✓ 人力路由已加载');
} catch (e) {
    logger.warn('⚠ 人力路由加载失败:', e.message);
}

try {
    // 机型路由
    const machineTypeRoutes = require('./machineTypes');
    router.use('/machine-types', machineTypeRoutes);
    console.log('✓ 机型路由已加载');
} catch (e) {
    logger.warn('⚠ 机型路由加载失败:', e.message);
}

try {
    // 导出路由
    const exportRoutes = require('./export');
    router.use('/export', exportRoutes);
    console.log('✓ 导出路由已加载');
} catch (e) {
    logger.warn('⚠ 导出路由加载失败:', e.message);
}

try {
    // 认证路由
    const authRoutes = require('./auth');
    router.use('/auth', authRoutes);
    console.log('✓ 认证路由已加载');
} catch (e) {
    logger.warn('⚠ 认证路由加载失败:', e.message);
}

try {
    // 项目路由
    const projectRoutes = require('./projects');
    router.use('/projects', projectRoutes);
    console.log('✓ 项目路由已加载');
} catch (e) {
    logger.warn('⚠ 项目路由加载失败:', e.message);
}

try {
    // 看板路由
    const dashboardRoutes = require('./dashboard');
    router.use('/dashboard', dashboardRoutes);
    console.log('✓ 看板路由已加载');
} catch (e) {
    logger.warn('⚠ 看板路由加载失败:', e.message);
}

try {
    // 数据集路由
    const datasetRoutes = require('./datasets');
    router.use('/datasets', datasetRoutes);
    console.log('✓ 数据集路由已加载');
} catch (e) {
    logger.warn('⚠ 数据集路由加载失败:', e.message);
}

try {
    // 周报路由
    const weeklyReportRoutes = require('./weeklyReport');
    router.use('/weekly-report', weeklyReportRoutes);
    console.log('✓ 周报路由已加载');
} catch (e) {
    logger.warn('⚠ 周报路由加载失败:', e.message);
}

try {
    // 视图路由
    const viewRoutes = require('./views');
    router.use('/views', viewRoutes);
    console.log('✓ 视图路由已加载');
} catch (e) {
    logger.warn('⚠ 视图路由加载失败:', e.message);
}

try {
    // 厂房空间分析路由
    const spaceRoutes = require('./space');
    router.use('/space', spaceRoutes);
    console.log('✓ 厂房空间路由已加载');
} catch (e) {
    logger.warn('⚠ 厂房空间路由加载失败:', e.message);
}

module.exports = router;
