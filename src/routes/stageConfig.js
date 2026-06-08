/**
 * 阶段配置路由
 * 管理各生产阶段的人力系数配置
 */

const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/error');
const { success, error } = require('../utils/response');
const stageConfig = require('../config/stageConfig');

/**
 * GET /api/stage-config
 * 获取所有阶段配置
 */
router.get('/', asyncHandler(async (req, res) => {
    const config = stageConfig.getStageConfig();

    success(res, config, '获取成功');
}));

/**
 * GET /api/stage-config/:base
 * 获取指定基地的阶段配置
 */
router.get('/:base', asyncHandler(async (req, res) => {
    const { base } = req.params;
    const allConfig = stageConfig.getStageConfig();
    const config = allConfig.filter(c => c.base === base);

    success(res, config, '获取成功');
}));

/**
 * PUT /api/stage-config/:id
 * 更新阶段配置
 */
router.put('/:id', asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { coefficient } = req.body;

    if (coefficient === undefined || coefficient < 0) {
        return error(res, '请提供有效的人力系数', 400);
    }

    const updated = stageConfig.updateStageConfig(id, { coefficient });

    success(res, updated, '配置更新成功');
}));

/**
 * POST /api/stage-config/reset
 * 重置为默认配置
 */
router.post('/reset', asyncHandler(async (req, res) => {
    const defaultConfig = stageConfig.resetToDefault();

    success(res, defaultConfig, '已重置为默认配置');
}));

/**
 * GET /api/stage-config/stats/:base
 * 获取指定基地的统计
 */
router.get('/stats/:base', asyncHandler(async (req, res) => {
    const { base } = req.params;
    const { year, month } = req.query;

    const now = new Date();
    const targetYear = year ? parseInt(year) : now.getFullYear();
    const targetMonth = month ? parseInt(month) - 1 : now.getMonth();

    const monthStart = new Date(targetYear, targetMonth, 1);
    const monthEnd = new Date(targetYear, targetMonth + 1, 0);

    const stats = stageConfig.getBaseStats(base, monthStart, monthEnd);

    success(res, {
        base,
        year: targetYear,
        month: targetMonth + 1,
        stats
    }, '获取成功');
}));

module.exports = router;
