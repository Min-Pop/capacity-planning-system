/**
 * 视图CRUD模块
 * 处理视图的增删改查
 */

const db = require('../../models/database');
const { unsetOtherDefaultViews } = require('./defaults');

/**
 * 获取所有视图
 * @returns {Array}
 */
function getAllViews() {
  return db.getAllViews();
}

/**
 * 根据ID获取视图
 * @param {string} id - 视图ID
 * @returns {Object|null}
 */
function getViewById(id) {
  return db.getViewById(id);
}

/**
 * 创建视图
 * @param {Object} data - 视图数据
 * @returns {Object}
 */
function createView(data) {
  if (!data.name) {
    throw new Error('视图名称不能为空');
  }
  
  if (!data.config || typeof data.config !== 'object') {
    throw new Error('视图配置不能为空');
  }
  
  const view = {
    name: data.name,
    description: data.description || '',
    config: data.config,
    is_default: data.is_default || false,
    is_system: data.is_system || false,
    created_by: data.created_by || null
  };
  
  if (view.is_default) {
    unsetOtherDefaultViews();
  }
  
  return db.createView(view);
}

/**
 * 更新视图
 * @param {string} id - 视图ID
 * @param {Object} data - 更新数据
 * @returns {Object}
 */
function updateView(id, data) {
  const existing = db.getViewById(id);
  if (!existing) {
    throw new Error('视图不存在');
  }
  
  if (existing.is_system && data.config) {
    if (JSON.stringify(data.config) !== JSON.stringify(existing.config)) {
      throw new Error('系统视图配置不允许修改');
    }
  }
  
  const updates = {};
  if (data.name !== undefined) updates.name = data.name;
  if (data.description !== undefined) updates.description = data.description;
  if (data.config !== undefined) updates.config = data.config;
  if (data.is_default !== undefined) updates.is_default = data.is_default;
  
  if (updates.is_default) {
    unsetOtherDefaultViews(id);
  }
  
  return db.updateView(id, updates);
}

/**
 * 删除视图
 * @param {string} id - 视图ID
 * @returns {boolean}
 */
function deleteView(id) {
  const existing = db.getViewById(id);
  if (!existing) {
    throw new Error('视图不存在');
  }
  
  if (existing.is_system) {
    throw new Error('系统视图不允许删除');
  }
  
  return db.deleteView(id);
}

/**
 * 获取默认视图
 * @returns {Object|null}
 */
function getDefaultView() {
  return db.getDefaultView();
}

/**
 * 设置默认视图
 * @param {string} id - 视图ID
 * @returns {Object}
 */
function setDefaultView(id) {
  const existing = db.getViewById(id);
  if (!existing) {
    throw new Error('视图不存在');
  }
  
  unsetOtherDefaultViews(id);
  
  return db.updateView(id, { is_default: true });
}

module.exports = {
  getAllViews,
  getViewById,
  createView,
  updateView,
  deleteView,
  getDefaultView,
  setDefaultView
};
