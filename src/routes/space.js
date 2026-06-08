/**
 * 厂房空间分析路由
 */

const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { success, error } = require('../utils/response');
const { calculateSpaceAnalysis, getSpaceConfigSummary } = require('../services/space/analysis');
const db = require('../models/database');

/**
 * GET /api/space/analysis
 * 获取厂房空间分析数据（1-12月）
 * Query: year, base
 */
router.get('/analysis', asyncHandler(async (req, res) => {
    const { year, base } = req.query;
    const yearNum = year ? parseInt(year) : new Date().getFullYear();
    
    const data = calculateSpaceAnalysis(yearNum, base);
    
    success(res, {
        year: yearNum,
        base: base || 'all',
        data
    }, '获取成功');
}));

/**
 * GET /api/space/config
 * 获取厂房空间配置
 */
router.get('/config', asyncHandler(async (req, res) => {
    const { year } = req.query;
    const configs = db.getAllSpaceConfig();
    
    let result = configs;
    if (year) {
        result = configs.filter(c => c.year === parseInt(year));
    }
    
    success(res, result, '获取成功');
}));

/**
 * POST /api/space/config
 * 保存/更新厂房空间配置
 */
router.post('/config', asyncHandler(async (req, res) => {
    const { base, spacePerUnit, totalCapacity, year } = req.body;
    
    if (!base || spacePerUnit === undefined || totalCapacity === undefined) {
        return error(res, '基地、单台占用空间和总容量为必填项', 400);
    }
    
    const config = db.upsertSpaceConfig({
        base,
        spacePerUnit: parseFloat(spacePerUnit),
        totalCapacity: parseFloat(totalCapacity),
        year: year || new Date().getFullYear()
    });
    
    success(res, config, '保存成功');
}));

module.exports = router;
