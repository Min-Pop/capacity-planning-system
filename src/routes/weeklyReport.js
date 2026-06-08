/**
 * 周报路由模块
 * 处理周报生成和查询相关的API请求
 */

const express = require('express');
const router = express.Router();
const weeklyReportService = require('../services/weeklyReport');
const { authMiddleware, managerMiddleware } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');
const { success, error } = require('../utils/response');

/**
 * POST /api/weekly-report/generate
 * 生成周报
 */
router.post('/generate', managerMiddleware, asyncHandler(async (req, res) => {
    const { weekNumber, base = 'all' } = req.body;

    const report = weeklyReportService.generateWeeklyReport({
        weekNumber,
        base
    });

    success(res, report, '生成成功', 201);
}));

/**
 * GET /api/weekly-report
 * 获取周报列表
 */
router.get('/', authMiddleware, asyncHandler(async (req, res) => {
    const { base, weekNumber } = req.query;

    const reports = weeklyReportService.getWeeklyReportList({
        base,
        weekNumber
    });

    success(res, reports, '获取成功');
}));

/**
 * GET /api/weekly-report/by-week/:weekNumber
 * 根据周次获取周报
 */
router.get('/by-week/:weekNumber', authMiddleware, asyncHandler(async (req, res) => {
    const { weekNumber } = req.params;
    const { base = 'all' } = req.query;

    const report = weeklyReportService.getWeeklyReportByWeek({
        weekNumber,
        base
    });

    success(res, report, '获取成功');
}));

/**
 * POST /api/weekly-report/compare
 * 对比多周数据
 */
router.post('/compare', authMiddleware, asyncHandler(async (req, res) => {
    const { weekNumbers, base = 'all' } = req.body;

    if (!Array.isArray(weekNumbers) || weekNumbers.length < 2) {
        return error(res, '至少需要选择两周进行对比', 400);
    }

    const result = weeklyReportService.compareWeeks({
        weekNumbers,
        base
    });

    success(res, result, '获取成功');
}));

/**
 * GET /api/weekly-report/changes
 * 获取节点变更明细
 */
router.get('/changes', authMiddleware, asyncHandler(async (req, res) => {
    const { weekNumber, base = 'all' } = req.query;
    const report = weeklyReportService.getWeeklyReportByWeek({ weekNumber, base });

    success(res, {
        weekNumber,
        base,
        changes: report?.details || []
    }, '获取成功');
}));

/**
 * GET /api/weekly-report/new-projects
 * 获取新增项目
 */
router.get('/new-projects', authMiddleware, asyncHandler(async (req, res) => {
    const { weekNumber, base = 'all' } = req.query;
    const report = weeklyReportService.getWeeklyReportByWeek({ weekNumber, base });

    success(res, report?.new_machines || [], '获取成功');
}));

/**
 * GET /api/weekly-report/shipments
 * 获取出货明细
 */
router.get('/shipments', authMiddleware, asyncHandler(async (req, res) => {
    const { weekNumber, base = 'all' } = req.query;
    const report = weeklyReportService.getWeeklyReportByWeek({ weekNumber, base });

    success(res, report?.details?.shipped || [], '获取成功');
}));

/**
 * GET /api/weekly-report/export
 * 导出周报
 */
router.get('/export', authMiddleware, asyncHandler(async (req, res) => {
    const { weekNumber, base = 'all' } = req.query;
    const report = weeklyReportService.getWeeklyReportByWeek({ weekNumber, base });

    res.setHeader('Content-Disposition', `attachment; filename="weekly-report-${weekNumber}.json"`);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.send(JSON.stringify(report || {}, null, 2));
}));

/**
 * GET /api/weekly-report/:id
 * 获取周报
 * 注意：此路由必须放在所有 /xxx 静态路由之后，避免被提前匹配
 */
router.get('/:id', authMiddleware, asyncHandler(async (req, res) => {
    const { id } = req.params;
    const report = weeklyReportService.getWeeklyReport(id);

    if (!report) {
        return error(res, '周报不存在', 404);
    }

    success(res, report, '获取成功');
}));

module.exports = router;
