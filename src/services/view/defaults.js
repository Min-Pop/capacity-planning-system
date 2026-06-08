/**
 * 视图默认配置模块
 * 处理默认视图和初始化
 */

const db = require('../../models/database');

/**
 * 取消其他默认视图
 * @param {string} excludeId - 排除的视图ID
 */
function unsetOtherDefaultViews(excludeId = null) {
  const views = db.getAllViews();
  views.forEach(view => {
    if (view.is_default && view.id !== excludeId) {
      db.updateView(view.id, { is_default: false });
    }
  });
}

/**
 * 初始化默认视图
 */
function initDefaultViews() {
  const views = db.getAllViews();
  
  if (views.length === 0) {
    createOverviewView();
    createLoadView();
    createProgressView();
  }
}

function createOverviewView() {
  db.createView({
    name: '产能概览',
    description: '显示各阶段项目统计',
    config: {
      type: 'overview',
      columns: ['contract_no', 'customer', 'region', 'process_name', 'machine_type', 'base'],
      filters: { base: 'all', stage: 'all' },
      groupBy: 'stage'
    },
    is_default: true,
    is_system: true
  });
}

function createLoadView() {
  db.createView({
    name: '负荷分析',
    description: '显示各基地负荷情况',
    config: {
      type: 'load',
      columns: ['contract_no', 'customer', 'base', 'machine_type', 'machine_install_start', 'machine_install_end'],
      filters: { base: 'all' },
      groupBy: 'base'
    },
    is_default: false,
    is_system: true
  });
}

function createProgressView() {
  db.createView({
    name: '进度跟踪',
    description: '显示项目进度详情',
    config: {
      type: 'progress',
      columns: ['contract_no', 'customer', 'process_name', 'po_date', 'design_end', 'purchase_end', 
                'machine_install_start', 'machine_install_end', 'elec_install_start', 'elec_install_end',
                'debug_start', 'debug_end', 'ship_plan_date'],
      filters: { base: 'all', stage: 'all' },
      sortBy: 'ship_plan_date'
    },
    is_default: false,
    is_system: true
  });
}

module.exports = {
  unsetOtherDefaultViews,
  initDefaultViews
};
