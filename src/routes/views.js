/**
 * 视图路由模块
 * 处理视图管理相关的API请求
 */

const express = require('express');
const router = express.Router();
const viewService = require('../services/view');
const { authMiddleware } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/views
 * 获取视图列表
 */
router.get('/', authMiddleware, asyncHandler(async (req, res) => {
  const views = viewService.getAllViews();
  
  res.json({
    success: true,
    data: views
  });
}));

/**
 * GET /api/views/default
 * 获取默认视图
 */
router.get('/default', authMiddleware, asyncHandler(async (req, res) => {
  const view = viewService.getDefaultView();
  
  if (!view) {
    return res.status(404).json({
      success: false,
      message: '默认视图不存在'
    });
  }
  
  res.json({
    success: true,
    data: view
  });
}));

/**
 * GET /api/views/:id
 * 获取单个视图
 */
router.get('/:id', authMiddleware, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const view = viewService.getViewById(id);
  
  if (!view) {
    return res.status(404).json({
      success: false,
      message: '视图不存在'
    });
  }
  
  res.json({
    success: true,
    data: view
  });
}));

/**
 * POST /api/views
 * 创建视图
 */
router.post('/', authMiddleware, asyncHandler(async (req, res) => {
  const { name, description, config, is_default } = req.body;
  
  const view = viewService.createView({
    name,
    description,
    config,
    is_default,
    created_by: req.user?.id
  });
  
  res.status(201).json({
    success: true,
    data: view
  });
}));

/**
 * PUT /api/views/:id
 * 更新视图
 */
router.put('/:id', authMiddleware, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, description, config, is_default } = req.body;
  
  const view = viewService.updateView(id, {
    name,
    description,
    config,
    is_default
  });
  
  res.json({
    success: true,
    data: view
  });
}));

/**
 * DELETE /api/views/:id
 * 删除视图
 */
router.delete('/:id', authMiddleware, asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  viewService.deleteView(id);
  
  res.json({
    success: true,
    message: '视图已删除'
  });
}));

/**
 * PUT /api/views/:id/default
 * 设置默认视图
 */
router.put('/:id/default', authMiddleware, asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  const view = viewService.setDefaultView(id);
  
  res.json({
    success: true,
    data: view
  });
}));

module.exports = router;
