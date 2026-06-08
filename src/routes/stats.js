/**
 * 统计路由模块
 * 处理统计查询相关的API请求
 */

const express = require('express');
const router = express.Router();
const statsService = require('../services/stats');
// const { authMiddleware } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/stats/phase
 * 获取各阶段统计
 * Query参数:
 *   - base: 基地 (huizhou/ningde/ningbo/all)
 *   - startDate: 开始日期
 *   - endDate: 结束日期
 *   - periodType: 周期类型 (week/month/quarter)
 */
router.get('/phase', asyncHandler(async (req, res) => {
  let { base = 'all', startDate, endDate, periodType = 'month' } = req.query;
  
  if (!startDate || !endDate) {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    startDate = firstDay.toISOString().slice(0, 10);
    endDate = lastDay.toISOString().slice(0, 10);
  }
  
  const result = statsService.calculateStats({
    base,
    startDate,
    endDate,
    periodType
  });
  
  res.json({
    success: true,
    data: result
  });
}));

/**
 * GET /api/stats/projects
 * 按阶段获取项目列表
 * Query参数:
 *   - base: 基地
 *   - stage: 阶段 (可选)
 *   - date: 统计日期 (可选，默认为今天)
 */
router.get('/projects', asyncHandler(async (req, res) => {
  const { base = 'all', stage, date } = req.query;
  
  const result = statsService.getProjectsByStage({
    base,
    stage,
    date
  });
  
  res.json({
    success: true,
    data: result
  });
}));

/**
 * GET /api/stats/load
 * 获取负荷统计
 * Query参数:
 *   - base: 基地
 *   - date: 统计日期 (可选)
 */
router.get('/load', asyncHandler(async (req, res) => {
  const { base = 'all', date } = req.query;
  
  const result = statsService.getLoadStats({
    base,
    date
  });
  
  res.json({
    success: true,
    data: result
  });
}));

/**
 * GET /api/stats/bases
 * 获取基地列表
 */
router.get('/bases', asyncHandler(async (req, res) => {
  const bases = statsService.getBases();
  
  res.json({
    success: true,
    data: bases
  });
}));

module.exports = router;
