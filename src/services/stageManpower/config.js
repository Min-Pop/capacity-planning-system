/**
 * 阶段与人力类型配置服务
 * 定义各生产阶段需要的人力类型及系数
 * 
 * 核心概念：
 * - 阶段(Stage): 设计、采购、机装、电装、调试、出货
 * - 人力类型(ManpowerType): 研发机械、研发电气、机装、电装、调试
 * - 系数(Coefficient): 每台设备需要多少人力（人/台）
 * - 映射(Mapping): 哪个阶段需要哪几种人力
 */

const db = require('../../models/database');
const { randomUUID } = require('crypto');

function createId() {
  return randomUUID();
}

// ==========================================
// 默认配置
// ==========================================

const DEFAULT_STAGES = [
  { code: 'design', name: '设计', sequence: 1, type: 'manpower' },
  { code: 'purchase', name: '采购', sequence: 2, type: 'capacity' },
  { code: 'machine_install', name: '机装', sequence: 3, type: 'manpower' },
  { code: 'elec_install', name: '电装', sequence: 4, type: 'manpower' },
  { code: 'debug', name: '调试', sequence: 5, type: 'manpower' },
  { code: 'ship', name: '出货', sequence: 6, type: 'none' }
];

const DEFAULT_MANPOWER_TYPES = [
  { code: 'rd_mechanical', name: '研发机械人力', category: 'rd', unit: '人/台' },
  { code: 'rd_electrical', name: '研发电气人力', category: 'rd', unit: '人/台' },
  { code: 'machine_worker', name: '机装人力', category: 'production', unit: '人/台' },
  { code: 'elec_worker', name: '电装人力', category: 'production', unit: '人/台' },
  { code: 'debugger', name: '调试人力', category: 'production', unit: '人/台' }
  // 注：出货由机装/电装人力完成，不需要单独定义
];

// 阶段 -> 人力类型 映射配置（哪些阶段需要哪些人力）
// 注：出货阶段由机装/电装人力完成，不单独配置
const DEFAULT_STAGE_MANPOWER_MAP = {
  design: ['rd_mechanical', 'rd_electrical'],
  machine_install: ['machine_worker'],
  elec_install: ['elec_worker', 'rd_electrical'],
  debug: ['debugger', 'rd_mechanical', 'rd_electrical']
  // ship: 出货阶段无需配置人力
};

// 阶段 + 人力类型 -> 系数 配置
const DEFAULT_COEFFICIENTS = {
  // 设计阶段
  'design:rd_mechanical': 0.3,
  'design:rd_electrical': 0.3,
  // 机装阶段
  'machine_install:machine_worker': 1.2,
  // 电装阶段
  'elec_install:elec_worker': 1.0,
  'elec_install:rd_electrical': 0.2,
  // 调试阶段
  'debug:debugger': 0.8,
  'debug:rd_mechanical': 0.1,
  'debug:rd_electrical': 0.2
};

const DEFAULT_PURCHASE_CAPACITY = {
  monthlyCapacity: 50,
  periodType: 'month'
};

// ==========================================
// 初始化
// ==========================================

function initDefaultConfig() {
  const data = db.readDB();
  
  // 清理：删除已废弃的出货人力类型
  if (data.manpowerTypes) {
    data.manpowerTypes = data.manpowerTypes.filter(t => t.code !== 'ship_worker');
  }
  
  // 初始化或修复阶段定义
  if (!data.stageDefinitions?.length) {
    // 全新初始化
    data.stageDefinitions = DEFAULT_STAGES.map(s => ({
      id: createId(),
      ...s,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }));
  } else {
    // 修复现有阶段：添加缺少的 type 字段
    const typeMap = {
      design: 'manpower',
      purchase: 'capacity',
      machine_install: 'manpower',
      elec_install: 'manpower',
      debug: 'manpower',
      ship: 'none'
    };
    
    data.stageDefinitions.forEach(stage => {
      if (!stage.type && typeMap[stage.code]) {
        stage.type = typeMap[stage.code];
        stage.updatedAt = new Date().toISOString();
      }
    });
  }
  
  // 初始化人力类型
  if (!data.manpowerTypes?.length) {
    data.manpowerTypes = DEFAULT_MANPOWER_TYPES.map(m => ({
      id: createId(),
      ...m,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }));
  }
  
  // 初始化阶段-人力映射
  if (!data.stageManpowerMap) {
    data.stageManpowerMap = {};
  }
  
  // 清理：移除所有对ship_worker的引用
  const shipWorkerType = data.manpowerTypes.find(t => t.code === 'ship_worker');
  if (shipWorkerType) {
    for (const stageId in data.stageManpowerMap) {
      data.stageManpowerMap[stageId] = data.stageManpowerMap[stageId].filter(
        id => id !== shipWorkerType.id
      );
    }
  }
  
  // 默认映射
  const stages = data.stageDefinitions;
  const types = data.manpowerTypes;
  
  for (const [stageCode, typeCodes] of Object.entries(DEFAULT_STAGE_MANPOWER_MAP)) {
    const stage = stages.find(s => s.code === stageCode);
    if (!stage) continue;
    
    // 只在不存在时初始化，不覆盖用户已配置的
    if (!data.stageManpowerMap[stage.id]) {
      data.stageManpowerMap[stage.id] = typeCodes
        .map(code => types.find(t => t.code === code)?.id)
        .filter(Boolean);
    }
  }
  
  // 初始化系数
  if (!data.coefficients) {
    data.coefficients = {};
  }
  
  // 清理：删除与ship_worker相关的系数
  const shipWorkerTypeForCoef = data.manpowerTypes.find(t => t.code === 'ship_worker');
  if (shipWorkerTypeForCoef) {
    for (const key in data.coefficients) {
      if (key.includes(shipWorkerTypeForCoef.id)) {
        delete data.coefficients[key];
      }
    }
  }
  
  // 默认系数（只在空数据时填充）
  for (const [key, value] of Object.entries(DEFAULT_COEFFICIENTS)) {
    const [stageCode, typeCode] = key.split(':');
    const stage = stages.find(s => s.code === stageCode);
    const type = types.find(t => t.code === typeCode);
    if (stage && type && data.coefficients[`${stage.id}:${type.id}`] === undefined) {
      data.coefficients[`${stage.id}:${type.id}`] = value;
    }
  }
  
  // 初始化采购产能
  if (!data.purchaseCapacityConfig) {
    data.purchaseCapacityConfig = {
      id: createId(),
      ...DEFAULT_PURCHASE_CAPACITY,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }
  
  db.writeDB(data);
}

// ==========================================
// 查询接口
// ==========================================

function getStages() {
  initDefaultConfig();
  const data = db.readDB();
  return data.stageDefinitions.sort((a, b) => a.sequence - b.sequence);
}

function getManpowerTypes() {
  initDefaultConfig();
  const data = db.readDB();
  return data.manpowerTypes;
}

function getPurchaseCapacity() {
  initDefaultConfig();
  const data = db.readDB();
  return data.purchaseCapacityConfig;
}

/**
 * 获取阶段的完整配置（包含该阶段需要的人力类型及系数）
 */
function getStageConfig(stageId) {
  initDefaultConfig();
  const data = db.readDB();
  
  const stage = data.stageDefinitions.find(s => s.id === stageId);
  if (!stage) return null;
  
  const manpowerTypeIds = data.stageManpowerMap[stageId] || [];
  const manpowerTypes = manpowerTypeIds.map(id => {
    const type = data.manpowerTypes.find(t => t.id === id);
    if (!type) return null;
    
    const coefKey = `${stageId}:${id}`;
    const coefficient = data.coefficients[coefKey] ?? 1.0;
    
    return {
      ...type,
      coefficient
    };
  }).filter(Boolean);
  
  return {
    ...stage,
    manpowerTypes
  };
}

/**
 * 获取阶段-人力类型映射
 */
function getStageManpowerMapping() {
  initDefaultConfig();
  const data = db.readDB();
  const stages = getStages();
  const types = getManpowerTypes();

  // 构建映射关系
  const mapping = {};
  for (const stage of stages) {
    const manpowerTypeIds = data.stageManpowerMap[stage.id] || [];
    mapping[stage.id] = {
      stageId: stage.id,
      stageCode: stage.code,
      stageName: stage.name,
      manpowerTypes: manpowerTypeIds.map(id => {
        const type = types.find(t => t.id === id);
        return type ? { id: type.id, code: type.code, name: type.name } : null;
      }).filter(Boolean)
    };
  }

  return mapping;
}

/**
 * 获取完整配置（用于前端展示）
 */
function getFullConfig() {
  initDefaultConfig();
  const data = db.readDB();
  const stages = getStages();
  const types = getManpowerTypes();
  
  // 构建阶段配置列表
  const stageConfigs = stages.map(stage => {
    const manpowerTypeIds = data.stageManpowerMap[stage.id] || [];
    const manpowerTypes = manpowerTypeIds.map(id => {
      const type = types.find(t => t.id === id);
      if (!type) return null;
      
      const coefKey = `${stage.id}:${id}`;
      const coefficient = data.coefficients[coefKey] ?? 1.0;
      
      return {
        id: type.id,
        code: type.code,
        name: type.name,
        category: type.category,
        unit: type.unit,
        coefficient
      };
    }).filter(Boolean);
    
    return {
      id: stage.id,
      code: stage.code,
      name: stage.name,
      type: stage.type,
      sequence: stage.sequence,
      manpowerTypes
    };
  });
  
  return {
    stages: stageConfigs,
    manpowerTypes: types.map(t => ({
      id: t.id,
      code: t.code,
      name: t.name,
      category: t.category,
      unit: t.unit
    })),
    purchaseCapacity: data.purchaseCapacityConfig
  };
}

// ==========================================
// 更新接口
// ==========================================

/**
 * 更新阶段的人力类型配置
 * @param {string} stageId - 阶段ID
 * @param {Array<string>} manpowerTypeIds - 人力类型ID列表
 */
function updateStageManpower(stageId, manpowerTypeIds) {
  const data = db.readDB();
  data.stageManpowerMap[stageId] = manpowerTypeIds;
  db.writeDB(data);
  return true;
}

/**
 * 更新系数
 * @param {string} stageId - 阶段ID
 * @param {string} manpowerTypeId - 人力类型ID
 * @param {number} coefficient - 系数值
 */
function updateCoefficient(stageId, manpowerTypeId, coefficient) {
  const data = db.readDB();
  const key = `${stageId}:${manpowerTypeId}`;
  data.coefficients[key] = parseFloat(coefficient) || 0;
  db.writeDB(data);
  return true;
}

/**
 * 批量更新阶段配置
 * @param {Array} stageConfigs - 阶段配置列表 [{stageId, manpowerTypes: [{manpowerTypeId, coefficient}]}]
 */
function updateStageConfigs(stageConfigs) {
  const data = db.readDB();
  
  for (const config of stageConfigs) {
    const { stageId, manpowerTypes } = config;
    
    // 更新阶段-人力映射
    data.stageManpowerMap[stageId] = manpowerTypes.map(mt => mt.manpowerTypeId);
    
    // 更新系数
    for (const mt of manpowerTypes) {
      const key = `${stageId}:${mt.manpowerTypeId}`;
      data.coefficients[key] = parseFloat(mt.coefficient) || 0;
    }
  }
  
  db.writeDB(data);
  return true;
}

/**
 * 更新采购产能配置
 */
function updatePurchaseCapacity(config) {
  const data = db.readDB();
  data.purchaseCapacityConfig = {
    ...data.purchaseCapacityConfig,
    monthlyCapacity: parseInt(config.monthlyCapacity) || 50,
    updatedAt: new Date().toISOString()
  };
  db.writeDB(data);
  return data.purchaseCapacityConfig;
}

/**
 * 保存模板配置
 * @param {Object} templateConfigs - 模板配置 {high: {name, coefficients}, normal: {...}, low: {...}}
 */
function saveTemplateConfigs(templateConfigs) {
  const data = db.readDB();
  data.templateConfigs = templateConfigs;
  data.templateConfigsUpdatedAt = new Date().toISOString();
  db.writeDB(data);
  return true;
}

/**
 * 获取模板配置
 */
function getTemplateConfigs() {
  initDefaultConfig();
  const data = db.readDB();
  return data.templateConfigs || {
    high: { name: '复杂项目', coefficients: {} },
    normal: { name: '标准项目', coefficients: {} },
    low: { name: '简单项目', coefficients: {} }
  };
}

// ==========================================
// 计算接口
// ==========================================

/**
 * 获取某阶段某人力类型的系数
 */
function getCoefficient(stageId, manpowerTypeId) {
  initDefaultConfig();
  const data = db.readDB();
  const key = `${stageId}:${manpowerTypeId}`;
  return data.coefficients[key] ?? 1.0;
}

/**
 * 获取某阶段的所有人力类型及系数
 */
function getStageManpowerWithCoefficients(stageCode) {
  initDefaultConfig();
  const data = db.readDB();
  
  const stage = data.stageDefinitions.find(s => s.code === stageCode);
  if (!stage) return [];
  
  const manpowerTypeIds = data.stageManpowerMap[stage.id] || [];
  
  return manpowerTypeIds.map(id => {
    const type = data.manpowerTypes.find(t => t.id === id);
    if (!type) return null;
    
    const coefKey = `${stage.id}:${id}`;
    const coefficient = data.coefficients[coefKey] ?? 1.0;
    
    return {
      id: type.id,
      code: type.code,
      name: type.name,
      category: type.category,
      coefficient
    };
  }).filter(Boolean);
}

module.exports = {
  initDefaultConfig,
  getStages,
  getManpowerTypes,
  getPurchaseCapacity,
  getStageConfig,
  getFullConfig,
  getStageManpowerMapping,
  updateStageManpower,
  updateCoefficient,
  updateStageConfigs,
  updatePurchaseCapacity,
  getCoefficient,
  getStageManpowerWithCoefficients,
  saveTemplateConfigs,
  getTemplateConfigs
};
