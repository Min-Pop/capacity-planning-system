/**
 * 周报生成模块
 * 处理周报生成核心逻辑
 */

const db = require('../../models/database');
const { calculateStage } = require('../stats');
const { getCurrentWeek, parseWeek } = require('../../utils/dateUtils');
const { matchBaseFilter } = require('../../utils/baseUtils');

/**
 * 生成周报
 * @param {Object} params - 生成参数
 * @returns {Object}
 */
function generateWeeklyReport(params) {
  const { weekNumber, base = 'all' } = params;
  
  const targetWeek = weekNumber || getCurrentWeek();
  const weekInfo = parseWeek(targetWeek);
  
  if (!weekInfo) {
    throw new Error('无效的周次格式');
  }
  
  const statDate = new Date(weekInfo.end);
  let projects = db.getProjectsByWeek(targetWeek);
  
  if (base !== 'all') {
    projects = projects.filter(p => matchBaseFilter(p.base, base));
  }
  
  const { stats, load, newMachines } = calculateStats(projects, weekInfo, statDate);
  
  const report = buildReport(targetWeek, base, weekInfo, projects, stats, load, newMachines);
  
  const saved = db.createWeeklyReport(report);
  
  return {
    id: saved.id,
    ...report
  };
}

/**
 * 计算统计数据
 */
function calculateStats(projects, weekInfo, statDate) {
  const stats = initStats();
  const load = initLoad();
  const newMachines = [];
  
  projects.forEach(project => {
    const stage = calculateStage(project, statDate);
    if (!stage) return;
    
    processStage(stage, project, stats, load, newMachines, weekInfo);
  });
  
  return { stats, load, newMachines };
}

function initStats() {
  return {
    pending_design: { count: 0, projects: [] },
    design: { count: 0, projects: [] },
    purchase: { count: 0, projects: [] },
    machine: { count: 0, projects: [] },
    elec: { count: 0, projects: [] },
    debug: { count: 0, projects: [] },
    fat: { count: 0, projects: [] },
    packing: { count: 0, projects: [] },
    ship: { count: 0, projects: [] },
    done: { count: 0, projects: [] }
  };
}

function initLoad() {
  return {
    pending_design: { count: 0 },
    design: { count: 0 },
    purchase: { count: 0 },
    machine: { count: 0 },
    elec: { count: 0 },
    debug: { count: 0 },
    fat: { count: 0 },
    packing: { count: 0 },
    ship: { count: 0 },
    done: { count: 0 }
  };
}

function processStage(stage, project, stats, load, newMachines, weekInfo) {
  const processors = {
    pending_design: () => addProject(stats.pending_design, project),
    design: () => addProject(stats.design, project),
    purchase: () => addProject(stats.purchase, project),
    machine: () => processMachine(project, stats, load, newMachines, weekInfo),
    elec: () => processElec(project, stats, load),
    debug: () => processDebug(project, stats, load),
    fat: () => addProject(stats.fat, project),
    packing: () => addProject(stats.packing, project),
    ship: () => addProject(stats.ship, project),
    done: () => addProject(stats.done, project)
  };

  if (processors[stage]) processors[stage]();
}

function addProject(container, project) {
  container.count++;
  container.projects.push(project);
}

function processMachine(project, stats, load, newMachines, weekInfo) {
  stats.machine.count++;
  stats.machine.projects.push(project);
  load.machine.count++;

  const machineStart = project.machine_install_start;
  if (machineStart && machineStart >= weekInfo.start && machineStart <= weekInfo.end) {
    newMachines.push(project);
  }
}

function processElec(project, stats, load) {
  stats.elec.count++;
  stats.elec.projects.push(project);
  load.elec.count++;
}

function processDebug(project, stats, load) {
  stats.debug.count++;
  stats.debug.projects.push(project);
  load.debug.count++;
}

/**
 * 构建报告对象
 */
function buildReport(targetWeek, base, weekInfo, projects, stats, load, newMachines) {
  return {
    week_number: targetWeek,
    base: base,
    period: weekInfo,
    generated_at: new Date().toISOString(),
    summary: buildSummary(stats, projects),
    load_analysis: buildLoadAnalysis(load, newMachines),
    details: buildDetails(stats),
    new_machines: newMachines.map(p => formatProjectBrief(p)),
    highlights: generateHighlights(stats, newMachines)
  };
}

function buildSummary(stats, projects) {
  return {
    total_projects: projects.length,
    pending_design_count: stats.pending_design.count,
    design_count: stats.design.count,
    purchase_count: stats.purchase.count,
    machine_count: stats.machine.count,
    elec_count: stats.elec.count,
    debug_count: stats.debug.count,
    fat_count: stats.fat.count,
    packing_count: stats.packing.count,
    ready_to_ship_count: stats.ship.count,
    shipped_count: stats.done.count
  };
}

function buildLoadAnalysis(load, newMachines) {
  return {
    pending_design: { count: load.pending_design.count },
    design: { count: load.design.count },
    purchase: { count: load.purchase.count },
    machine: { count: load.machine.count, new_this_week: newMachines.length },
    elec: { count: load.elec.count },
    debug: { count: load.debug.count },
    fat: { count: load.fat.count },
    packing: { count: load.packing.count },
    ship: { count: load.ship.count },
    done: { count: load.done.count }
  };
}

function buildDetails(stats) {
  return {
    pending_design: stats.pending_design.projects.map(p => formatProjectBrief(p)),
    design: stats.design.projects.map(p => formatProjectBrief(p)),
    purchase: stats.purchase.projects.map(p => formatProjectBrief(p)),
    machine: stats.machine.projects.map(p => formatProjectBrief(p)),
    elec: stats.elec.projects.map(p => formatProjectBrief(p)),
    debug: stats.debug.projects.map(p => formatProjectBrief(p)),
    fat: stats.fat.projects.map(p => formatProjectBrief(p)),
    packing: stats.packing.projects.map(p => formatProjectBrief(p)),
    ship: stats.ship.projects.map(p => formatProjectBrief(p)),
    done: stats.done.projects.map(p => formatProjectBrief(p))
  };
}

/**
 * 格式化项目简要信息
 */
function formatProjectBrief(project) {
  return {
    id: project.id,
    contract_no: project.contract_no,
    customer: project.customer,
    region: project.region,
    process_name: project.process_name,
    machine_type: project.machine_type,
    base: project.base,
    po_date: project.po_date,
    design_end: project.design_end,
    purchase_end: project.purchase_end,
    machine_install_start: project.machine_install_start,
    machine_install_end: project.machine_install_end,
    elec_install_start: project.elec_install_start,
    elec_install_end: project.elec_install_end,
    debug_start: project.debug_start,
    debug_end: project.debug_end,
    ship_plan_date: project.ship_plan_date
  };
}

/**
 * 生成周报要点
 */
function generateHighlights(stats, newMachines) {
  const highlights = [];
  
  if (newMachines.length > 0) {
    highlights.push(`本周新增机装项目 ${newMachines.length} 个`);
  }
  if (stats.machine.count > 0) {
    highlights.push(`机装进行中 ${stats.machine.count} 个`);
  }
  if (stats.elec.count > 0) {
    highlights.push(`电装进行中 ${stats.elec.count} 个`);
  }
  if (stats.debug.count > 0) {
    highlights.push(`调试进行中 ${stats.debug.count} 个`);
  }
  if (stats.fat.count > 0) {
    highlights.push(`FAT进行中 ${stats.fat.count} 个`);
  }
  if (stats.ship.count > 0) {
    highlights.push(`本周出货 ${stats.ship.count} 个`);
  }
  if (highlights.length === 0) {
    highlights.push('本周暂无重要进展');
  }
  
  return highlights;
}

module.exports = {
  generateWeeklyReport,
  formatProjectBrief
};
