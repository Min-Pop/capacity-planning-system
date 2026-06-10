/**
 * 人力需求计算服务
 * 基于阶段-人力配置计算各阶段人力需求
 * 
 * 阶段定义与项目列表页保持一致：
 * - design: 设计中
 * - purchase: 采购中  
 * - material: 待发料
 * - machine: 机装中
 * - elec: 电装中
 * - debug: 调试中
 * - fat: FAT中
 * - ship: 待发货
 * - done: 已发货
 */

const db = require('../../models/database');
const configService = require('./config');
const { calculateStage } = require('../../utils/stageUtils');

/**
 * 计算项目当前阶段（统一使用 stageUtils）
 * 兼容旧接口，内部委托给统一算法
 */
function calcPhase(project, referenceDate = new Date()) {
  return calculateStage(project, referenceDate);
}

/**
 * 获取阶段统计（用于预览）- 与项目列表页保持一致
 */
function getStageStatsForPreview(projects, referenceDate = new Date()) {
  const list = projects || db.getProjectsForDashboard('latest');

  const stats = {
    pending_design: 0, // 待设计
    design: 0,      // 设计中
    purchase: 0,    // 采购中
    material: 0,    // 待发料
    machine: 0,     // 机装中
    elec: 0,        // 电装中
    debug: 0,       // 调试中
    fat: 0,         // FAT中
    packing: 0,     // packing
    ship: 0,        // 待发货
    done: 0         // 已发货
  };

  list.forEach(project => {
    const phase = calcPhase(project, referenceDate);
    if (stats[phase] !== undefined) {
      stats[phase] += Number(project.quantity) || 1;
    }
  });

  return stats;
}

/**
 * 计算人力需求
 * 将项目阶段映射到人力配置阶段
 */
function calculateManpowerDemand(params = {}) {
  const { referenceDate = new Date() } = params;
  
  // 获取配置
  const config = configService.getFullConfig();
  const purchaseCapacity = configService.getPurchaseCapacity();
  
  // 获取所有项目
  const projects = db.getProjectsForDashboard('latest')
    .filter(project => project.lifecycle_status !== 'shipped');

  // 统计各阶段项目数（与项目列表一致）
  const stageStats = getStageStatsForPreview(projects, referenceDate);
  
  // 阶段映射：项目阶段 -> 人力配置阶段
  // design -> 设计阶段（研发人力）
  // purchase -> 采购阶段（产能统计）
  // material -> 等待阶段（不计人力）
  // machine -> 机装阶段（机装人力）
  // elec -> 电装阶段（电装+研发电气）
  // debug -> 调试阶段（调试+研发支持）
  // fat/ship/done -> 完成阶段
  
  const stageMap = new Map(config.stages.map(s => [s.code, s]));

  const result = {
    stats: stageStats,
    purchase: {
      stage: 'purchase',
      stageName: '采购',
      type: 'capacity',
      count: stageStats.purchase,
      capacity: purchaseCapacity.monthlyCapacity,
      loadRate: Math.round((stageStats.purchase / purchaseCapacity.monthlyCapacity) * 100)
    },
    manpower: []
  };

  // 计算人力阶段需求
  // 1. 设计阶段：design
  if (stageStats.design > 0) {
    const designStage = stageMap.get('design');
    if (designStage) {
      designStage.manpowerTypes?.forEach(mt => {
        result.manpower.push({
          stage: 'design',
          stageName: '设计',
          manpowerType: mt.name,
          category: mt.category,
          projectCount: stageStats.design,
          coefficient: mt.coefficient,
          demand: Math.round(stageStats.design * mt.coefficient * 10) / 10,
          formula: `${stageStats.design}台 × ${mt.coefficient} = ${(stageStats.design * mt.coefficient).toFixed(1)}人`
        });
      });
    }
  }

  // 2. 机装阶段：machine
  if (stageStats.machine > 0) {
    const machineStage = stageMap.get('machine_install');
    if (machineStage) {
      machineStage.manpowerTypes?.forEach(mt => {
        result.manpower.push({
          stage: 'machine',
          stageName: '机装',
          manpowerType: mt.name,
          category: mt.category,
          projectCount: stageStats.machine,
          coefficient: mt.coefficient,
          demand: Math.round(stageStats.machine * mt.coefficient * 10) / 10,
          formula: `${stageStats.machine}台 × ${mt.coefficient} = ${(stageStats.machine * mt.coefficient).toFixed(1)}人`
        });
      });
    }
  }

  // 3. 电装阶段：elec
  if (stageStats.elec > 0) {
    const elecStage = stageMap.get('elec_install');
    if (elecStage) {
      elecStage.manpowerTypes?.forEach(mt => {
        result.manpower.push({
          stage: 'elec',
          stageName: '电装',
          manpowerType: mt.name,
          category: mt.category,
          projectCount: stageStats.elec,
          coefficient: mt.coefficient,
          demand: Math.round(stageStats.elec * mt.coefficient * 10) / 10,
          formula: `${stageStats.elec}台 × ${mt.coefficient} = ${(stageStats.elec * mt.coefficient).toFixed(1)}人`
        });
      });
    }
  }

  // 4. 调试阶段：debug
  if (stageStats.debug > 0) {
    const debugStage = stageMap.get('debug');
    if (debugStage) {
      debugStage.manpowerTypes?.forEach(mt => {
        result.manpower.push({
          stage: 'debug',
          stageName: '调试',
          manpowerType: mt.name,
          category: mt.category,
          projectCount: stageStats.debug,
          coefficient: mt.coefficient,
          demand: Math.round(stageStats.debug * mt.coefficient * 10) / 10,
          formula: `${stageStats.debug}台 × ${mt.coefficient} = ${(stageStats.debug * mt.coefficient).toFixed(1)}人`
        });
      });
    }
  }
  
  return result;
}

module.exports = {
  calculateManpowerDemand,
  getStageStatsForPreview,
  calcPhase
};
