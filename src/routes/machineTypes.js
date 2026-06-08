/**
 * 机型路由模块
 * 处理机型系数配置相关的API请求
 */

const express = require('express');
const router = express.Router();
const machineTypeService = require('../services/machineType');
const { inferMachineType } = require('../services/machineType/matcher');
const { authMiddleware, managerMiddleware } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');
const { success, error } = require('../utils/response');

/**
 * GET /api/machine-types
 * 获取机型列表
 */
router.get('/', authMiddleware, asyncHandler(async (req, res) => {
    const machineTypes = machineTypeService.getAllMachineTypes();

    success(res, machineTypes, '获取成功');
}));

/**
 * GET /api/machine-types/stats
 * 获取机型统计
 */
router.get('/stats/overview', authMiddleware, asyncHandler(async (req, res) => {
    const stats = machineTypeService.getMachineTypeStats();

    success(res, stats, '获取成功');
}));

/**
 * GET /api/machine-types/:id
 * 获取单个机型
 */
router.get('/:id', authMiddleware, asyncHandler(async (req, res) => {
    const { id } = req.params;
    const machineType = machineTypeService.getMachineTypeById(id);

    if (!machineType) {
        return error(res, '机型不存在', 404);
    }

    success(res, machineType, '获取成功');
}));

/**
 * POST /api/machine-types
 * 创建机型
 */
router.post('/', managerMiddleware, asyncHandler(async (req, res) => {
    const { name, short_name, keywords, description, category, coefficients, standard_duration, is_active } = req.body;

    const machineType = machineTypeService.createMachineType({
        name,
        short_name,
        keywords,
        description,
        category,
        coefficients,
        standard_duration,
        is_active
    });

    success(res, machineType, '创建成功', 201);
}));

/**
 * PUT /api/machine-types/batch-coefficients
 * 批量更新机型系数（必须在 /:id 之前定义）
 */
router.put('/batch-coefficients', managerMiddleware, asyncHandler(async (req, res) => {
    const { updates } = req.body;

    if (!Array.isArray(updates) || updates.length === 0) {
        return error(res, '更新数据不能为空', 400);
    }

    const results = [];
    const errors = [];

    for (const item of updates) {
        const { id, coefficients } = item;
        if (!id || !coefficients) {
            errors.push({ id, message: '缺少id或coefficients' });
            continue;
        }
        try {
            const updated = machineTypeService.updateCoefficients(id, coefficients);
            results.push(updated);
        } catch (err) {
            errors.push({ id, message: err.message });
        }
    }

    success(res, { updated: results.length, errors, data: results }, `成功更新 ${results.length} 条机型系数`);
}));

/**
 * PUT /api/machine-types/:id
 * 更新机型
 */
router.put('/:id', managerMiddleware, asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { name, short_name, keywords, description, category, coefficients, standard_duration, is_active } = req.body;

    const machineType = machineTypeService.updateMachineType(id, {
        name,
        short_name,
        keywords,
        description,
        category,
        coefficients,
        standard_duration,
        is_active
    });

    success(res, machineType, '更新成功');
}));

/**
 * PUT /api/machine-types/:id/coefficients
 * 更新机型系数
 */
router.put('/:id/coefficients', managerMiddleware, asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { design, purchase, machine_install, elec_install, debug } = req.body;

    const machineType = machineTypeService.updateCoefficients(id, {
        design,
        purchase,
        machine_install,
        elec_install,
        debug
    });

    success(res, machineType, '更新成功');
}));

/**
 * DELETE /api/machine-types/:id
 * 删除机型
 */
router.delete('/:id', managerMiddleware, asyncHandler(async (req, res) => {
    const { id } = req.params;

    machineTypeService.deleteMachineType(id);

    success(res, null, '机型已删除');
}));

/**
 * POST /api/machine-types/test-match
 * 测试工序名称与机型关键词匹配
 */
router.post('/test-match', authMiddleware, asyncHandler(async (req, res) => {
    const { text = '' } = req.body || {};
    const machineTypes = machineTypeService.getAllMachineTypes();
    const result = inferMachineType(text, machineTypes);

    success(res, result, '匹配成功');
}));

module.exports = router;
