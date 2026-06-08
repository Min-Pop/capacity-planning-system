/**
 * 导入路由模块
 * 处理数据导入相关的API请求
 */

const express = require('express');
const router = express.Router();
const importService = require('../services/import');
const { authMiddleware, managerMiddleware } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');
const { success, error } = require('../utils/response');

/**
 * POST /api/import/analyze
 * 分析Excel文件，返回字段映射建议
 */
router.post('/analyze', managerMiddleware, asyncHandler(async (req, res) => {
    if (!req.files || !req.files.file) {
        return error(res, '请上传文件', 400);
    }

    const file = req.files.file;

    // 验证文件类型
    const allowedTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'application/octet-stream'
    ];

    if (!allowedTypes.includes(file.mimetype) && !file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
        return error(res, '只支持Excel文件 (.xlsx, .xls)', 400);
    }

    const result = importService.analyzeExcel(file.data);

    success(res, result, '分析成功');
}));

/**
 * POST /api/import/confirm
 * 确认导入数据
 */
router.post('/confirm', managerMiddleware, asyncHandler(async (req, res) => {
    if (!req.files || !req.files.file) {
        return error(res, '请上传文件', 400);
    }

    const { mappings, weekNumber, base } = req.body;

    if (!mappings) {
        return error(res, '字段映射不能为空', 400);
    }

    const file = req.files.file;

    const result = importService.confirmImport({
        fileBuffer: file.data,
        mappings: JSON.parse(mappings),
        weekNumber,
        base: base || 'huizhou'
    });

    success(res, result, '导入成功');
}));

/**
 * GET /api/import/history
 * 获取导入历史
 */
router.get('/history', authMiddleware, asyncHandler(async (req, res) => {
    const history = importService.getImportHistory();

    success(res, history, '获取成功');
}));

/**
 * GET /api/import/projects/:weekNumber
 * 根据周次获取导入的项目
 */
router.get('/projects/:weekNumber', authMiddleware, asyncHandler(async (req, res) => {
    const { weekNumber } = req.params;
    const projects = importService.getProjectsByWeekNumber(weekNumber);

    success(res, projects, '获取成功');
}));

module.exports = router;
