/**
 * 机型系数模板路由
 */

const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/errorHandler');
const templateService = require('../services/machineType/template');

/**
 * GET /api/machine-templates
 * 获取所有模板
 */
router.get('/', asyncHandler(async (req, res) => {
    const templates = templateService.getAllTemplates();
    res.json({
        success: true,
        data: templates
    });
}));

/**
 * GET /api/machine-templates/list
 * 获取机型列表
 */
router.get('/list', asyncHandler(async (req, res) => {
    const list = templateService.getMachineTypeList();
    res.json({
        success: true,
        data: list
    });
}));

/**
 * GET /api/machine-templates/:machineType
 * 按机型获取模板
 */
router.get('/:machineType', asyncHandler(async (req, res) => {
    const { machineType } = req.params;
    const templates = templateService.getTemplatesByMachineType(machineType);
    res.json({
        success: true,
        data: templates
    });
}));

/**
 * POST /api/machine-templates
 * 创建模板
 */
router.post('/', asyncHandler(async (req, res) => {
    const template = templateService.createTemplate(req.body);
    res.json({
        success: true,
        data: template,
        message: '模板创建成功'
    });
}));

/**
 * PUT /api/machine-templates/:id
 * 更新模板
 */
router.put('/:id', asyncHandler(async (req, res) => {
    const { id } = req.params;
    const template = templateService.updateTemplate(id, req.body);
    
    if (!template) {
        return res.status(404).json({
            success: false,
            message: '模板不存在'
        });
    }
    
    res.json({
        success: true,
        data: template,
        message: '模板更新成功'
    });
}));

/**
 * DELETE /api/machine-templates/:id
 * 删除模板
 */
router.delete('/:id', asyncHandler(async (req, res) => {
    const { id } = req.params;
    templateService.deleteTemplate(id);
    res.json({
        success: true,
        message: '模板删除成功'
    });
}));

/**
 * POST /api/machine-templates/match
 * 测试匹配
 */
router.post('/match', asyncHandler(async (req, res) => {
    const { processName, quantity = 1 } = req.body;
    
    const project = {
        process_name: processName,
        quantity: quantity
    };
    
    const template = templateService.matchTemplate(project);
    
    res.json({
        success: true,
        data: {
            matched: template.machine_type !== '未知',
            machineType: template.machine_type,
            templateName: template.name,
            coefficients: template.coefficients,
            duration: template.duration,
            estimatedManpower: {
                design: (template.coefficients.design * quantity).toFixed(1),
                machine: (template.coefficients.machine * quantity).toFixed(1),
                elec: (template.coefficients.elec * quantity).toFixed(1),
                debug: (template.coefficients.debug * quantity).toFixed(1)
            }
        }
    });
}));

/**
 * POST /api/machine-templates/batch-match
 * 批量匹配
 */
router.post('/batch-match', asyncHandler(async (req, res) => {
    const { projects } = req.body;
    
    const results = templateService.batchMatchTemplates(projects);
    
    res.json({
        success: true,
        data: results
    });
}));

module.exports = router;
