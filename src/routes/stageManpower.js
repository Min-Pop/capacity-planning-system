/**
 * 阶段与人力类型配置路由
 */

const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/errorHandler');
const configService = require('../services/stageManpower/config');
const coefficientService = require('../services/stageManpower/projectCoefficient');
const calculator = require('../services/stageManpower/calculator');

// ========== 阶段定义接口 ==========

/**
 * GET /api/stage-manpower/stages
 * 获取所有阶段定义
 */
router.get('/stages', asyncHandler(async (req, res) => {
  const stages = configService.getStages();
  res.json({ success: true, data: stages });
}));

/**
 * PUT /api/stage-manpower/stages/:id
 * 更新阶段定义
 */
router.put('/stages/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const stage = configService.updateStageDefinition(id, req.body);
  
  if (!stage) {
    return res.status(404).json({ success: false, message: '阶段不存在' });
  }
  
  res.json({ success: true, data: stage });
}));

// ========== 人力类型接口 ==========

/**
 * GET /api/stage-manpower/manpower-types
 * 获取所有人力类型
 */
router.get('/manpower-types', asyncHandler(async (req, res) => {
  const types = configService.getManpowerTypes();
  res.json({ success: true, data: types });
}));

/**
 * PUT /api/stage-manpower/manpower-types/:id
 * 更新人力类型
 */
router.put('/manpower-types/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const type = configService.updateManpowerType(id, req.body);
  
  if (!type) {
    return res.status(404).json({ success: false, message: '人力类型不存在' });
  }
  
  res.json({ success: true, data: type });
}));

/**
 * GET /api/stage-manpower/manpower-types/by-stage/:stageCode
 * 获取某阶段的人力类型
 */
router.get('/manpower-types/by-stage/:stageCode', asyncHandler(async (req, res) => {
  const { stageCode } = req.params;
  const types = configService.getManpowerTypesByStage(stageCode);
  res.json({ success: true, data: types });
}));

// ========== 阶段-人力映射接口 ==========

/**
 * GET /api/stage-manpower/mapping
 * 获取阶段-人力类型映射
 */
router.get('/mapping', asyncHandler(async (req, res) => {
  const mapping = configService.getStageManpowerMapping();
  res.json({ success: true, data: mapping });
}));

/**
 * PUT /api/stage-manpower/mapping/:stageId
 * 更新阶段-人力映射
 */
router.put('/mapping/:stageId', asyncHandler(async (req, res) => {
  const { stageId } = req.params;
  const { manpowerTypeIds } = req.body;
  
  configService.updateStageManpowerMapping(stageId, manpowerTypeIds);
  res.json({ success: true, message: '映射更新成功' });
}));

// ========== 项目系数接口 ==========

/**
 * GET /api/stage-manpower/project-coefficients/:projectId
 * 获取项目系数配置
 */
router.get('/project-coefficients/:projectId', asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const config = coefficientService.getProjectCoefficient(projectId);
  
  res.json({
    success: true,
    data: config,
    hasConfig: !!config
  });
}));

/**
 * POST /api/stage-manpower/project-coefficients
 * 保存项目系数配置
 */
router.post('/project-coefficients', asyncHandler(async (req, res) => {
  const config = coefficientService.saveProjectCoefficient(req.body);
  res.json({ success: true, data: config, message: '配置保存成功' });
}));

/**
 * POST /api/stage-manpower/project-coefficients/:projectId/apply-template
 * 应用复杂度模板
 */
router.post('/project-coefficients/:projectId/apply-template', asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { template } = req.body;
  
  const config = coefficientService.applyComplexityTemplate(projectId, template);
  res.json({ success: true, data: config, message: '模板应用成功' });
}));

/**
 * POST /api/stage-manpower/project-coefficients/batch-apply-template
 * 批量应用模板
 */
router.post('/project-coefficients/batch-apply-template', asyncHandler(async (req, res) => {
  const { projectIds, template } = req.body;
  
  const count = coefficientService.batchApplyTemplate(projectIds, template);
  res.json({
    success: true,
    message: `成功应用模板到 ${count} 个项目`,
    appliedCount: count
  });
}));

/**
 * GET /api/stage-manpower/project-coefficients/unconfigured
 * 获取未配置系数的项目
 */
router.get('/project-coefficients/unconfigured/list', asyncHandler(async (req, res) => {
  const projects = coefficientService.getUnconfiguredProjects();
  res.json({ success: true, data: projects });
}));

/**
 * GET /api/stage-manpower/templates
 * 获取复杂度模板列表
 */
router.get('/templates', asyncHandler(async (req, res) => {
  const templates = coefficientService.COMPLEXITY_TEMPLATES;
  const list = Object.entries(templates).map(([key, val]) => ({
    key,
    name: val.name,
    description: val.description
  }));
  res.json({ success: true, data: list });
}));

/**
 * POST /api/stage-manpower/calculate-demand
 * 计算项目需求
 */
router.post('/calculate-demand', asyncHandler(async (req, res) => {
  const { projectIds, stage, timeRange } = req.body;
  
  const db = require('../models/database');
  const data = db.readDB();
  const projects = data.projects.filter(p => projectIds.includes(p.id));
  
  const results = projects.map(project => {
    const demands = {};
    const manpowerTypes = configService.getManpowerTypesByStage(stage);
    
    for (const mp of manpowerTypes) {
      const coef = coefficientService.getEffectiveCoefficient(
        project.id,
        stage,
        mp.code
      );
      demands[mp.code] = {
        type: mp.name,
        coefficient: coef,
        quantity: project.quantity || 1,
        demand: parseFloat(((project.quantity || 1) * coef).toFixed(2))
      };
    }
    
    return {
      projectId: project.id,
      contractNo: project.contract_no,
      processName: project.process_name,
      stage: stage,
      demands: demands,
      totalDemand: Object.values(demands).reduce((sum, d) => sum + d.demand, 0)
    };
  });
  
  res.json({ success: true, data: results });
}));

// ========== 新配置接口 ==========

/**
 * GET /api/stage-manpower/full-config
 * 获取完整配置（包含所有阶段和系数）
 */
router.get('/full-config', asyncHandler(async (req, res) => {
  const config = configService.getFullConfig();
  const templateConfigs = configService.getTemplateConfigs();
  res.json({
    success: true,
    data: {
      ...config,
      templateConfigs
    }
  });
}));

/**
 * GET /api/stage-manpower/purchase-capacity
 * 获取采购产能配置
 */
router.get('/purchase-capacity', asyncHandler(async (req, res) => {
  const config = configService.getPurchaseCapacityConfig();
  res.json({
    success: true,
    data: config
  });
}));

/**
 * PUT /api/stage-manpower/purchase-capacity
 * 更新采购产能配置
 */
router.put('/purchase-capacity', asyncHandler(async (req, res) => {
  const { monthlyCapacity, periodType } = req.body;
  const config = configService.updatePurchaseCapacityConfig({
    monthlyCapacity,
    periodType
  });
  res.json({
    success: true,
    data: config,
    message: '采购产能配置已更新'
  });
}));

/**
 * POST /api/stage-manpower/coefficients
 * 保存系数配置
 */
router.post('/coefficients', asyncHandler(async (req, res) => {
  const { stageCoefficients, purchaseCapacity } = req.body;
  
  configService.saveCoefficients(stageCoefficients, purchaseCapacity);
  
  res.json({
    success: true,
    message: '系数配置已保存'
  });
}));

/**
 * POST /api/stage-manpower/calculate
 * 计算人力需求
 */
router.post('/calculate', asyncHandler(async (req, res) => {
  const { period, month } = req.body;
  const result = calculator.calculateManpowerDemand({ period, month });
  res.json({
    success: true,
    data: result
  });
}));

/**
 * GET /api/stage-manpower/stage-stats
 * 获取阶段统计（用于预览）
 */
router.get('/stage-stats', asyncHandler(async (req, res) => {
  const stats = calculator.getStageStatsForPreview();
  res.json({
    success: true,
    data: stats
  });
}));

/**
 * POST /api/stage-manpower/config
 * 保存完整配置
 */
router.post('/config', asyncHandler(async (req, res) => {
  const { stageConfigs, purchaseCapacity, templateConfigs } = req.body;
  
  // 保存阶段配置
  if (stageConfigs) {
    configService.updateStageConfigs(stageConfigs);
  }
  
  // 保存采购产能
  if (purchaseCapacity) {
    configService.updatePurchaseCapacity(purchaseCapacity);
  }
  
  // 保存模板配置
  if (templateConfigs) {
    configService.saveTemplateConfigs(templateConfigs);
  }
  
  res.json({
    success: true,
    message: '配置已保存'
  });
}));

module.exports = router;
