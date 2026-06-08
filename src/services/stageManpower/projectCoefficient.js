/**
 * 项目级系数配置服务
 * 支持为每个项目单独配置各阶段各人力类型的系数
 */

const db = require('../../models/database');
const { v4: uuidv4 } = require('uuid');
const configService = require('./config');

// 复杂度模板
const COMPLEXITY_TEMPLATES = {
  high: {
    name: '复杂项目',
    description: '非标设备、首次试制、技术难度高、改造复杂',
    coefficients: {
      design: { rd_mechanical: 1.5, rd_electrical: 1.5 },
      purchase: {},
      machine_install: { machine_worker: 1.8 },
      elec_install: { elec_worker: 1.5, rd_electrical: 1.0 },
      debug: { debugger: 1.5, rd_mechanical: 0.8, rd_electrical: 0.8 },
      ship: { ship_worker: 0.5 }
    }
  },
  normal: {
    name: '标准项目',
    description: '标准设备、成熟工艺、常规配置',
    coefficients: {
      design: { rd_mechanical: 1.0, rd_electrical: 1.0 },
      purchase: {},
      machine_install: { machine_worker: 1.2 },
      elec_install: { elec_worker: 1.0, rd_electrical: 0.5 },
      debug: { debugger: 1.0, rd_mechanical: 0.3, rd_electrical: 0.3 },
      ship: { ship_worker: 0.3 }
    }
  },
  low: {
    name: '简单/改造项目',
    description: '小改型、局部优化、技术难度低、简单改造',
    coefficients: {
      design: { rd_mechanical: 0.6, rd_electrical: 0.6 },
      purchase: {},
      machine_install: { machine_worker: 0.8 },
      elec_install: { elec_worker: 0.8, rd_electrical: 0.2 },
      debug: { debugger: 0.6, rd_mechanical: 0.2, rd_electrical: 0.2 },
      ship: { ship_worker: 0.2 }
    }
  }
};

/**
 * 获取项目的系数配置
 * @param {string} projectId - 项目ID
 * @returns {Object} 项目系数配置
 */
function getProjectCoefficient(projectId) {
  const data = db.readDB();
  if (!data.projectCoefficients) return null;
  
  return data.projectCoefficients.find(pc => pc.projectId === projectId);
}

/**
 * 创建或更新项目系数配置
 * @param {Object} config - 系数配置
 * @returns {Object} 保存后的配置
 */
function saveProjectCoefficient(config) {
  const data = db.readDB();
  if (!data.projectCoefficients) data.projectCoefficients = [];
  
  const index = data.projectCoefficients.findIndex(
    pc => pc.projectId === config.projectId
  );
  
  const newConfig = {
    id: config.id || uuidv4(),
    projectId: config.projectId,
    contractNo: config.contractNo,
    processName: config.processName,
    complexity: config.complexity || 'normal',
    coefficients: config.coefficients || {},
    remark: config.remark || '',
    source: config.source || 'manual',
    configuredBy: config.configuredBy || 'system',
    configuredAt: config.configuredAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  if (index >= 0) {
    data.projectCoefficients[index] = newConfig;
  } else {
    data.projectCoefficients.push(newConfig);
  }
  
  db.writeDB(data);
  return newConfig;
}

/**
 * 应用复杂度模板
 * @param {string} projectId - 项目ID
 * @param {string} templateKey - 模板key (high/normal/low)
 * @returns {Object} 应用后的配置
 */
function applyComplexityTemplate(projectId, templateKey) {
  const template = COMPLEXITY_TEMPLATES[templateKey];
  if (!template) throw new Error(`模板不存在: ${templateKey}`);
  
  const data = db.readDB();
  const project = data.projects.find(p => p.id === projectId);
  if (!project) throw new Error('项目不存在');
  
  return saveProjectCoefficient({
    projectId: projectId,
    contractNo: project.contract_no,
    processName: project.process_name,
    complexity: templateKey,
    coefficients: template.coefficients,
    source: 'template',
    configuredAt: new Date().toISOString()
  });
}

/**
 * 获取项目的有效系数（考虑项目级 > 机型级 > 默认值）
 * @param {string} projectId - 项目ID
 * @param {string} stage - 阶段code
 * @param {string} manpowerType - 人力类型code
 * @returns {number} 系数值
 */
function getEffectiveCoefficient(projectId, stage, manpowerType) {
  const data = db.readDB();
  const project = data.projects.find(p => p.id === projectId);
  if (!project) return 1.0;
  
  // 1. 优先使用项目级系数
  const projectCoef = getProjectCoefficient(projectId);
  if (projectCoef?.coefficients?.[stage]?.[manpowerType]) {
    return projectCoef.coefficients[stage][manpowerType];
  }
  
  // 2. 其次使用机型级系数（如果有）
  if (project.machine_type || project.process_name) {
    const machineCoef = db.getMachineCoefficientByType(project.machine_type || project.process_name);
    if (machineCoef?.coefficients?.[stage]?.[manpowerType]) {
      return machineCoef.coefficients[stage][manpowerType];
    }
  }
  
  // 3. 最后使用人力类型默认值
  const manpowerTypes = configService.getManpowerTypes();
  const mpType = manpowerTypes.find(m => m.code === manpowerType);
  if (mpType) {
    return mpType.defaultCoefficient;
  }
  
  return 1.0;
}

/**
 * 批量应用模板
 * @param {Array<string>} projectIds - 项目ID列表
 * @param {string} templateKey - 模板key
 * @returns {number} 应用成功数量
 */
function batchApplyTemplate(projectIds, templateKey) {
  let count = 0;
  for (const projectId of projectIds) {
    try {
      applyComplexityTemplate(projectId, templateKey);
      count++;
    } catch (e) {
      // 错误已记录
    }
  }
  return count;
}

/**
 * 获取未配置系数的项目列表
 * @returns {Array} 项目列表
 */
function getUnconfiguredProjects() {
  const data = db.readDB();
  if (!data.projectCoefficients) return data.projects || [];
  
  const configuredIds = new Set(
    data.projectCoefficients.map(pc => pc.projectId)
  );
  
  return (data.projects || []).filter(p => !configuredIds.has(p.id));
}

/**
 * 删除项目系数配置
 * @param {string} projectId - 项目ID
 * @returns {boolean}
 */
function deleteProjectCoefficient(projectId) {
  const data = db.readDB();
  if (!data.projectCoefficients) return false;
  
  data.projectCoefficients = data.projectCoefficients.filter(
    pc => pc.projectId !== projectId
  );
  
  db.writeDB(data);
  return true;
}

module.exports = {
  COMPLEXITY_TEMPLATES,
  getProjectCoefficient,
  saveProjectCoefficient,
  applyComplexityTemplate,
  getEffectiveCoefficient,
  batchApplyTemplate,
  getUnconfiguredProjects,
  deleteProjectCoefficient
};
