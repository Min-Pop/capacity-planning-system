/**
 * 视图服务 Barrel 导出
 * @module view
 */

const {
  getAllViews,
  getViewById,
  createView,
  updateView,
  deleteView,
  getDefaultView,
  setDefaultView
} = require('./crud');

const { initDefaultViews } = require('./defaults');

module.exports = {
  // CRUD
  getAllViews,
  getViewById,
  createView,
  updateView,
  deleteView,
  getDefaultView,
  setDefaultView,
  
  // 初始化
  initDefaultViews
};
