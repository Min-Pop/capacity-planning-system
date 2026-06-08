/**
 * 人力路由模块
 * 处理人力配置相关的API请求
 */

const express = require('express');
const router = express.Router();
const manpowerService = require('../services/manpower');
const { authMiddleware, managerMiddleware } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');
const { success, error } = require('../utils/response');

/**
 * GET /api/manpower-config
 * 获取人力配置
 * Query参数:
 *   - base: 基地
 *   - month: 月份 (YYYY-MM)
 */
router.get('/', authMiddleware, asyncHandler(async (req, res) => {
    const { base, month } = req.query;

    if (!base || !month) {
        return error(res, '基地和月份不能为空', 400);
    }

    const config = manpowerService.getManpowerConfig({ base, month });

    success(res, config, '获取成功');
}));

/**
 * PUT /api/manpower-config
 * 更新人力配置
 */
router.put('/', managerMiddleware, asyncHandler(async (req, res) => {
    const { base, month, personnel, working_hours, notes } = req.body;

    if (!base || !month) {
        return error(res, '基地和月份不能为空', 400);
    }

    const config = manpowerService.updateManpowerConfig({
        base,
        month,
        personnel,
        working_hours,
        notes,
        updated_by: req.user?.id
    });

    success(res, config, '更新成功');
}));

/**
 * POST /api/manpower-config/batch
 * 批量更新人力配置
 */
router.post('/batch', managerMiddleware, asyncHandler(async (req, res) => {
    const { configs } = req.body;

    if (!Array.isArray(configs)) {
        return error(res, '配置数据必须是数组', 400);
    }

    const results = manpowerService.batchUpdateManpowerConfig(configs);

    success(res, results, '更新成功');
}));

/**
 * GET /api/manpower-config/summary
 * 获取基地人力汇总
 * Query参数:
 *   - month: 月份 (可选)
 */
router.get('/summary/overview', authMiddleware, asyncHandler(async (req, res) => {
    const { month } = req.query;

    const summary = manpowerService.getBaseManpowerSummary({ month });

    success(res, summary, '获取成功');
}));

/**
 * GET /api/manpower-config/analysis
 * 获取人力负荷分析
 * Query参数:
 *   - base: 基地
 *   - month: 月份
 */
router.get('/analysis/load', authMiddleware, asyncHandler(async (req, res) => {
    const { base = 'all', month, granularity = 'month' } = req.query;

    if (!month) {
        return error(res, '月份不能为空', 400);
    }

    const analysis = manpowerService.getManpowerLoadAnalysis({ base, month, granularity });

    success(res, analysis, '获取成功');
}));

/**
 * GET /api/manpower-config/bases
 * 获取基地列表
 */
router.get('/meta/bases', authMiddleware, asyncHandler(async (req, res) => {
    const bases = manpowerService.getBases();

    success(res, bases, '获取成功');
}));

/**
 * GET /api/manpower-config/job-types
 * 获取工种列表
 */
router.get('/meta/job-types', authMiddleware, asyncHandler(async (req, res) => {
    const jobTypes = manpowerService.getJobTypes();

    success(res, jobTypes, '获取成功');
}));

module.exports = router;
