/**
 * ProjectAdapter - 项目数据适配器
 * 
 * 职责：将原始项目数据转换为图表可用的标准格式
 */

class ProjectAdapter {
  constructor(options = {}) {
    this.config = {
      dateField: options.dateField || 'machine_install_start',
      categoryField: options.categoryField || 'process_name',
      ...options
    };
  }
  
  /**
   * 转换数据
   * @param {Array} rawData - 原始项目数据
   * @returns {Object} 标准格式数据
   */
  transform(rawData) {
    if (!Array.isArray(rawData)) {
      console.warn('[ProjectAdapter] Expected array, got:', typeof rawData);
      return { categories: [], series: [] };
    }
    
    return {
      raw: rawData,
      count: rawData.length,
      byStage: this._groupByStage(rawData),
      byBase: this._groupByBase(rawData),
      byTime: this._groupByTime(rawData),
      timeline: this._generateTimeline(rawData)
    };
  }
  
  /**
   * 按阶段分组
   * @private
   */
  _groupByStage(projects) {
    const now = new Date();
    const stages = {
      '设计中': 0, '采购中': 0, '待发料': 0,
      '机装中': 0, '电装中': 0, '调试中': 0,
      'FAT中': 0, '待发货': 0, '已发货': 0
    };
    
    projects.forEach(p => {
      const stage = this._calculateStage(p, now);
      stages[stage] = (stages[stage] || 0) + 1;
    });
    
    return stages;
  }
  
  /**
   * 计算项目当前阶段
   * @private
   */
  _calculateStage(project, now) {
    const dates = {
      design: project.design_end ? new Date(project.design_end) : null,
      purchase: project.purchase_end ? new Date(project.purchase_end) : null,
      material: project.material_issue_start ? new Date(project.material_issue_start) : null,
      machine: {
        start: project.machine_install_start ? new Date(project.machine_install_start) : null,
        end: project.machine_install_end ? new Date(project.machine_install_end) : null
      },
      elec: {
        start: project.elec_install_start ? new Date(project.elec_install_start) : null,
        end: project.elec_install_end ? new Date(project.elec_install_end) : null
      },
      debug: project.debug_end ? new Date(project.debug_end) : null,
      fat: project.fat_end ? new Date(project.fat_end) : null,
      ship: project.ship_plan_date ? new Date(project.ship_plan_date) : null,
      done: project.ship_ready_date ? new Date(project.ship_ready_date) : null
    };
    
    if (dates.done && dates.done <= now) return '已发货';
    if (dates.ship && dates.ship <= now && (!dates.done || dates.done > now)) return '待发货';
    if (dates.fat && dates.fat > now) return 'FAT中';
    if (dates.debug && dates.debug > now && (!dates.fat || dates.fat > now)) return '调试中';
    if (dates.elec.start && dates.elec.start <= now && (!dates.elec.end || dates.elec.end > now)) return '电装中';
    if (dates.machine.start && dates.machine.start <= now && (!dates.machine.end || dates.machine.end > now)) return '机装中';
    if (dates.purchase && dates.purchase <= now && (!dates.material || dates.material > now)) return '待发料';
    if (dates.design && dates.design <= now && (!dates.purchase || dates.purchase > now)) return '采购中';
    return '设计中';
  }
  
  /**
   * 按基地分组
   * @private
   */
  _groupByBase(projects) {
    const bases = {};
    projects.forEach(p => {
      const base = this._extractBase(p.base);
      bases[base] = (bases[base] || 0) + 1;
    });
    return bases;
  }
  
  /**
   * 提取基地名称
   * @private
   */
  _extractBase(baseStr) {
    if (!baseStr) return '其他';
    if (baseStr.includes('惠州')) return '惠州';
    if (baseStr.includes('溧阳')) return '溧阳';
    return baseStr;
  }
  
  /**
   * 按时间分组
   * @private
   */
  _groupByTime(projects) {
    const byMonth = {};
    
    projects.forEach(p => {
      const date = p[this.config.dateField] ? new Date(p[this.config.dateField]) : null;
      if (!date || isNaN(date)) return;
      
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      byMonth[key] = (byMonth[key] || 0) + 1;
    });
    
    return byMonth;
  }
  
  /**
   * 生成时间线数据
   * @private
   */
  _generateTimeline(projects) {
    return projects.map(p => ({
      id: p.id,
      contract: p.contract_no,
      name: p.process_name,
      customer: p.customer,
      base: p.base,
      stage: this._calculateStage(p, new Date()),
      dates: {
        po: p.po_date,
        design: p.design_end,
        purchase: p.purchase_end,
        machineStart: p.machine_install_start,
        machineEnd: p.machine_install_end,
        elecStart: p.elec_install_start,
        elecEnd: p.elec_install_end,
        debug: p.debug_end,
        fat: p.fat_end,
        ship: p.ship_plan_date
      }
    }));
  }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ProjectAdapter;
}
