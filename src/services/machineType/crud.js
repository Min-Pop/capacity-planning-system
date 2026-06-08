/**
 * 机型CRUD模块
 * 处理机型的增删改查
 */

const db = require('../../models/database');
const { validateCoefficients } = require('./validator');

/**
 * 获取所有机型
 * @returns {Array}
 */
function getAllMachineTypes() {
  const types = db.getAllMachineTypes();
  return types || [];
}

/**
 * 根据ID获取机型
 * @param {string} id - 机型ID
 * @returns {Object|null}
 */
function getMachineTypeById(id) {
  return db.getMachineTypeById(id);
}

/**
 * 根据名称获取机型
 * @param {string} name - 机型名称
 * @returns {Object|null}
 */
function getMachineTypeByName(name) {
  return db.getMachineTypeByName(name);
}

/**
 * 创建机型
 * @param {Object} data - 机型数据
 * @returns {Object}
 */
function createMachineType(data) {
  if (!data.name) {
    throw new Error('机型名称不能为空');
  }
  
  const existing = db.getMachineTypeByName(data.name);
  if (existing) {
    throw new Error('机型名称已存在');
  }
  
  validateCoefficients(data);
  
  const machineType = buildMachineType(data);
  
  return db.createMachineType(machineType);
}

function buildMachineType(data) {
  return {
    name: data.name.trim(),
    short_name: data.short_name || '',
    keywords: Array.isArray(data.keywords) ? data.keywords.map(k => String(k).trim()).filter(Boolean) : [],
    description: data.description || '',
    category: data.category || '',
    coefficients: {
      design: data.coefficients?.design || 1.0,
      purchase: data.coefficients?.purchase || 1.0,
      machine_install: data.coefficients?.machine_install || 1.0,
      elec_install: data.coefficients?.elec_install || 1.0,
      debug: data.coefficients?.debug || 1.0
    },
    standard_duration: {
      design: data.standard_duration?.design || 30,
      purchase: data.standard_duration?.purchase || 45,
      machine_install: data.standard_duration?.machine_install || 30,
      elec_install: data.standard_duration?.elec_install || 15,
      debug: data.standard_duration?.debug || 20
    },
    is_active: data.is_active !== undefined ? data.is_active : true
  };
}

/**
 * 更新机型
 * @param {string} id - 机型ID
 * @param {Object} data - 更新数据
 * @returns {Object}
 */
function updateMachineType(id, data) {
  const existing = db.getMachineTypeById(id);
  if (!existing) {
    throw new Error('机型不存在');
  }
  
  if (data.name && data.name !== existing.name) {
    const nameExists = db.getMachineTypeByName(data.name);
    if (nameExists && nameExists.id !== id) {
      throw new Error('机型名称已存在');
    }
  }
  
  validateCoefficients(data);
  
  const updates = buildUpdates(existing, data);
  
  return db.updateMachineType(id, updates);
}

function buildUpdates(existing, data) {
  const updates = {};
  
  if (data.name !== undefined) updates.name = data.name.trim();
  if (data.short_name !== undefined) updates.short_name = data.short_name;
  if (data.description !== undefined) updates.description = data.description;
  if (data.category !== undefined) updates.category = data.category;
  if (data.is_active !== undefined) updates.is_active = data.is_active;
  if (data.keywords !== undefined) {
    updates.keywords = Array.isArray(data.keywords)
      ? data.keywords.map(k => String(k).trim()).filter(Boolean)
      : [];
  }
  
  if (data.coefficients) {
    updates.coefficients = { ...existing.coefficients, ...data.coefficients };
  }
  
  if (data.standard_duration) {
    updates.standard_duration = { ...existing.standard_duration, ...data.standard_duration };
  }
  
  return updates;
}

/**
 * 删除机型
 * @param {string} id - 机型ID
 * @returns {boolean}
 */
function deleteMachineType(id) {
  const existing = db.getMachineTypeById(id);
  if (!existing) {
    throw new Error('机型不存在');
  }
  
  const projects = db.getAllProjects();
  const relatedProjects = projects.filter(p => p.machine_type === existing.name);
  
  if (relatedProjects.length > 0) {
    throw new Error(`该机型已被 ${relatedProjects.length} 个项目使用，无法删除`);
  }
  
  return db.deleteMachineType(id);
}

/**
 * 更新机型系数
 * @param {string} id - 机型ID
 * @param {Object} coefficients - 系数数据
 * @returns {Object}
 */
function updateCoefficients(id, coefficients) {
  const existing = db.getMachineTypeById(id);
  if (!existing) {
    throw new Error('机型不存在');
  }
  
  validateCoefficients({ coefficients });
  
  const updated = { ...existing.coefficients, ...coefficients };
  
  return db.updateMachineType(id, { coefficients: updated });
}

module.exports = {
  getAllMachineTypes,
  getMachineTypeById,
  getMachineTypeByName,
  createMachineType,
  updateMachineType,
  deleteMachineType,
  updateCoefficients
};
