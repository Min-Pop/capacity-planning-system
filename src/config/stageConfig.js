/**
 * 阶段配置管理
 * 定义各生产阶段的人力计算规则
 */

const db = require('../models/database');

// 阶段定义
const STAGES = [
  { id: 'design', name: '设计', field: 'design_end', coefficient: 0.5 },
  { id: 'purchase', name: '采购', field: 'purchase_end', coefficient: 0.3 },
  { id: 'material', name: '发料', field: 'material_issue_start', coefficient: 0.2 },
  { id: 'machine', name: '机装', field: 'machine_install_start', coefficient: 1.0 },
  { id: 'elec', name: '电装', field: 'elec_install_start', coefficient: 1.0 },
  { id: 'debug', name: '调试', field: 'debug_start', coefficient: 0.8 },
  { id: 'ship', name: '发货', field: 'ship_plan_date', coefficient: 0.3 }
];

// 基地定义
const BASES = ['惠州', '溧阳'];

/**
 * 获取阶段配置
 * @returns {Array} 阶段配置数组
 */
function getStageConfig() {
  const data = db.readDB();
  if (!data.stageConfig || data.stageConfig.length === 0) {
    // 返回默认配置
    return generateDefaultConfig();
  }
  return data.stageConfig;
}

/**
 * 生成默认阶段配置
 * @returns {Array} 默认配置
 */
function generateDefaultConfig() {
  const config = [];
  
  BASES.forEach(base => {
    STAGES.forEach(stage => {
      config.push({
        id: `${base}-${stage.id}`,
        base: base,
        stage: stage.id,
        stageName: stage.name,
        coefficient: stage.coefficient,  // 人力系数（人/台）
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    });
  });
  
  return config;
}

/**
 * 保存阶段配置
 * @param {Array} config - 配置数组
 */
function saveStageConfig(config) {
  const data = db.readDB();
  data.stageConfig = config.map(item => ({
    ...item,
    updatedAt: new Date().toISOString()
  }));
  db.writeDB(data);
}

/**
 * 更新单条配置
 * @param {string} id - 配置ID
 * @param {Object} updates - 更新内容
 */
function updateStageConfig(id, updates) {
  const data = db.readDB();
  const index = data.stageConfig.findIndex(c => c.id === id);
  
  if (index === -1) {
    throw new Error('配置不存在');
  }
  
  data.stageConfig[index] = {
    ...data.stageConfig[index],
    ...updates,
    updatedAt: new Date().toISOString()
  };
  
  db.writeDB(data);
  return data.stageConfig[index];
}

/**
 * 重置为默认配置
 */
function resetToDefault() {
  const defaultConfig = generateDefaultConfig();
  saveStageConfig(defaultConfig);
  return defaultConfig;
}

/**
 * 计算阶段人力需求
 * @param {Array} projects - 项目数组
 * @param {string} base - 基地
 * @param {string} stage - 阶段
 * @param {Date} startDate - 开始日期
 * @param {Date} endDate - 结束日期
 * @returns {Object} 人力需求统计
 */
function calculateStageDemand(projects, base, stage, startDate, endDate) {
  const config = getStageConfig();
  const stageConfig = config.find(c => c.base === base && c.stage === stage);
  
  if (!stageConfig) {
    return { demand: 0, projects: [], coefficient: 1.0 };
  }
  
  // 筛选符合条件的项目
  const filteredProjects = projects.filter(p => {
    // 检查基地
    const projectBase = String(p.region || '');
    if (!projectBase.includes(base)) return false;
    
    // 检查阶段日期是否在范围内
    const stageField = getStageField(stage);
    const stageDate = p[stageField];
    
    if (!stageDate) return false;
    
    const date = new Date(stageDate);
    return date >= startDate && date <= endDate;
  });
  
  // 计算需求人力
  const projectCount = filteredProjects.length;
  const demand = projectCount * stageConfig.coefficient;
  
  return {
    demand: Math.round(demand * 10) / 10,
    projects: filteredProjects,
    coefficient: stageConfig.coefficient,
    projectCount: projectCount
  };
}

/**
 * 获取阶段对应的字段名
 * @param {string} stage - 阶段ID
 * @returns {string} 字段名
 */
function getStageField(stage) {
  const stageMap = {
    'design': 'design_end',
    'purchase': 'purchase_end',
    'material': 'material_issue_start',
    'machine': 'machine_install_start',
    'elec': 'elec_install_start',
    'debug': 'debug_start',
    'ship': 'ship_plan_date'
  };
  return stageMap[stage] || stage;
}

/**
 * 获取基地统计
 * @param {string} base - 基地名称
 * @param {Date} monthStart - 月份开始日期
 * @param {Date} monthEnd - 月份结束日期
 * @returns {Object} 各阶段统计
 */
function getBaseStats(base, monthStart, monthEnd) {
  const projects = db.getAllProjects ? db.getAllProjects() : [];
  
  const stats = {};
  const stageIds = ['machine', 'elec', 'debug']; // 主要关注机装、电装、调试
  
  stageIds.forEach(stage => {
    const result = calculateStageDemand(projects, base, stage, monthStart, monthEnd);
    stats[stage] = result;
  });
  
  return stats;
}

module.exports = {
  STAGES,
  BASES,
  getStageConfig,
  saveStageConfig,
  updateStageConfig,
  resetToDefault,
  calculateStageDemand,
  getBaseStats,
  getStageField
};
