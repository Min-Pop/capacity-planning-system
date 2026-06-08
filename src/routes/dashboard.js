/**
 * 看板路由模块
 * 处理Dashboard布局和数据API
 */

const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { getOverview, calculateManpowerSummary, calculateManpowerGaps } = require('../services/dashboard/overview');
const { detectDelayRisks } = require('../services/dashboard/delayRisk');
const { calculateManpowerDemand } = require('../services/stageManpower/calculator');
const manpowerService = require('../services/manpower');

// 内存存储布局（生产环境应持久化到数据库）
let savedLayout = null;

/**
 * GET /api/dashboard/data
 * 获取看板综合数据
 */
router.get('/data', asyncHandler(async (req, res) => {
    const { base = 'all', timeRange = '1m', periodType = 'month' } = req.query;
    const overview = getOverview({ base, timeRange, periodType });

    res.json({
        success: true,
        data: overview
    });
}));

/**
 * GET /api/dashboard/stage/:base/:stage
 * 获取指定基地和阶段的数据
 */
router.get('/stage/:base/:stage', asyncHandler(async (req, res) => {
    const { base, stage } = req.params;
    res.json({
        success: true,
        data: {
            base,
            stage,
            months: ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'],
            stockData: [],
            outflowData: [],
            loadData: []
        }
    });
}));

/**
 * GET /api/dashboard/overview/:type
 * 获取设计/采购/出货等概览数据
 */
router.get('/overview/:type', asyncHandler(async (req, res) => {
    const { type } = req.params;
    res.json({
        success: true,
        data: {
            type,
            months: ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'],
            values: []
        }
    });
}));

/**
 * GET /api/dashboard/delay-risks
 * 获取延期风险清单
 */
router.get('/delay-risks', asyncHandler(async (req, res) => {
    const { base = 'all' } = req.query;
    const risks = detectDelayRisks({ base });

    res.json({
        success: true,
        data: {
            total: risks.totalRisks,
            byType: risks.byType,
            highPriority: risks.highPriority || [],
            mediumPriority: risks.mediumPriority || [],
            lowPriority: risks.lowPriority || []
        }
    });
}));

/**
 * GET /api/dashboard/manpower-analysis
 * 获取人力规划分析
 */
router.get('/manpower-analysis', asyncHandler(async (req, res) => {
    const { base = 'all', month } = req.query;
    const targetMonth = month || new Date().toISOString().slice(0, 7);
    const manpowerAnalysis = calculateManpowerDemand({ referenceDate: new Date() });
    const loadAnalysis = manpowerService.getManpowerLoadAnalysis({ base, month: targetMonth });

    res.json({
        success: true,
        data: {
            month: targetMonth,
            current: calculateManpowerSummary(manpowerAnalysis),
            gaps: calculateManpowerGaps(manpowerAnalysis),
            loadAnalysis
        }
    });
}));

/**
 * GET /api/dashboard/base-comparison
 * 获取基地对比数据
 */
router.get('/base-comparison', asyncHandler(async (req, res) => {
    const bases = ['huizhou', 'liyang', 'external'];
    const data = bases.map(base => {
        const overview = getOverview({ base, timeRange: '1m', periodType: 'month' });
        return {
            base,
            summary: overview.summary,
            manpower: overview.manpower?.current || { demand: 0, config: 0 }
        };
    });

    res.json({
        success: true,
        data
    });
}));

/**
 * GET /api/dashboard/layout
 * 获取保存的布局
 */
router.get('/layout', asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: {
            layout: savedLayout || []
        }
    });
}));

/**
 * POST /api/dashboard/layout
 * 保存布局
 */
router.post('/layout', asyncHandler(async (req, res) => {
    const { layout } = req.body;
    savedLayout = layout || null;
    res.json({
        success: true,
        message: '布局保存成功',
        data: { layout: savedLayout }
    });
}));

module.exports = router;
