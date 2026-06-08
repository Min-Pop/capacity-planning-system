/**
 * ManpowerCalculator - 人力需求计算器
 * 
 * 核心算法：根据项目数据、机型系数、阶段分布，计算各阶段人力需求
 * 
 * 计算公式：
 * 阶段人力需求 = Σ(该阶段各机型项目数 × 对应机型在该阶段的人力系数)
 * 
 * 示例：
 * - 机装阶段有 5 台焊接机(系数1.0) + 3 台叠片机(系数1.3)
 * - 机装需求人力 = 5×1.0 + 3×1.3 = 8.9 ≈ 9 人
 */

class ManpowerCalculator {
  constructor(options = {}) {
    // 机型系数数据源
    this.machineTypeService = options.machineTypeService;
    
    // 人力配置数据源
    this.manpowerService = options.manpowerService;
    
    // 缓存
    this._cache = new Map();
    this._cacheExpiry = options.cacheExpiry || 5 * 60 * 1000; // 5分钟
  }
  
  /**
   * 计算人力需求（主入口）
   * @param {Array} projects - 项目列表
   * @param {Object} options - 计算选项
   * @returns {Promise<Object>} 计算结果
   */
  async calculate(projects, options = {}) {
    const {
      base = null,           // 筛选基地
      timeRange = null,      // 时间范围 { start, end }
      granularity = 'week',  // 时间粒度：day/week/month
      includeComparison = true  // 是否包含现有人力对比
    } = options;
    
    // 1. 过滤项目
    let filteredProjects = this._filterProjects(projects, { base, timeRange });
    
    // 2. 按时间粒度分组
    const timeGroups = this._groupByTime(filteredProjects, granularity);
    
    // 3. 获取机型系数
    const machineCoefficients = await this._getMachineCoefficients();
    
    // 4. 计算各时间段、各阶段的人力需求
    const results = [];
    for (const [timeKey, groupProjects] of timeGroups) {
      const stageStats = this._calculateStageDistribution(groupProjects, timeKey);
      const manpowerDemand = this._calculateDemandByStage(stageStats, machineCoefficients);
      
      const result = {
        time: timeKey,
        granularity,
        stages: stageStats,
        demand: manpowerDemand,
        totalDemand: Object.values(manpowerDemand).reduce((a, b) => a + b, 0)
      };
      
      // 5. 获取现有人力（如需要）
      if (includeComparison) {
        const currentManpower = await this._getCurrentManpower(base, timeKey, granularity);
        result.currentManpower = currentManpower;
        result.gap = this._calculateGap(manpowerDemand, currentManpower);
        result.utilization = this._calculateUtilization(manpowerDemand, currentManpower);
      }
      
      results.push(result);
    }
    
    // 按时间排序
    results.sort((a, b) => a.time.localeCompare(b.time));
    
    return {
      summary: this._generateSummary(results),
      timeline: results,
      metadata: {
        projectCount: filteredProjects.length,
        base,
        granularity,
        calculationTime: new Date().toISOString()
      }
    };
  }
  
  /**
   * 过滤项目
   * @private
   */
  _filterProjects(projects, filters) {
    return projects.filter(p => {
      // 基地筛选
      if (filters.base && p.base) {
        const projectBase = String(p.base);
        if (!projectBase.includes(filters.base)) return false;
      }
      
      // 时间范围筛选
      if (filters.timeRange) {
        const projectDate = new Date(p.machine_install_start || p.design_end || p.created_at);
        if (filters.timeRange.start && projectDate < new Date(filters.timeRange.start)) return false;
        if (filters.timeRange.end && projectDate > new Date(filters.timeRange.end)) return false;
      }
      
      return true;
    });
  }
  
  /**
   * 按时间粒度分组
   * @private
   */
  _groupByTime(projects, granularity) {
    const groups = new Map();
    
    projects.forEach(p => {
      // 使用 machine_install_start 作为参考时间点
      const date = new Date(p.machine_install_start || p.po_date || Date.now());
      const key = this._formatTimeKey(date, granularity);
      
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key).push(p);
    });
    
    return groups;
  }
  
  /**
   * 格式化时间键
   * @private
   */
  _formatTimeKey(date, granularity) {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    
    switch (granularity) {
      case 'day':
        return `${year}-${month}-${day}`;
      case 'week': {
        const week = this._getWeekNumber(d);
        return `${year}-W${String(week).padStart(2, '0')}`;
      }
      case 'month':
        return `${year}-${month}`;
      default:
        return `${year}-${month}`;
    }
  }
  
  /**
   * 获取周数
   * @private
   */
  _getWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  }
  
  /**
   * 计算阶段分布（某天/周/月，各阶段有多少项目）
   * @private
   */
  _calculateStageDistribution(projects, timeKey) {
    // 将时间键转换为日期范围
    const { startDate, endDate } = this._parseTimeRange(timeKey);
    
    const stats = {
      design: [],
      purchase: [],
      material: [],
      machine: [],
      elec: [],
      debug: [],
      ship: []
    };
    
    projects.forEach(p => {
      // 判断项目在该时间段内处于哪些阶段
      // 简化逻辑：根据 machine_install_start 推断主要阶段
      const miStart = p.machine_install_start ? new Date(p.machine_install_start) : null;
      const miEnd = p.machine_install_end ? new Date(p.machine_install_end) : null;
      const eiStart = p.elec_install_start ? new Date(p.elec_install_start) : null;
      const eiEnd = p.elec_install_end ? new Date(p.elec_install_end) : null;
      const debugEnd = p.debug_end ? new Date(p.debug_end) : null;
      
      // 机装阶段
      if (miStart && miStart <= endDate && (!miEnd || miEnd >= startDate)) {
        stats.machine.push(p);
      }
      
      // 电装阶段
      if (eiStart && eiStart <= endDate && (!eiEnd || eiEnd >= startDate)) {
        stats.elec.push(p);
      }
      
      // 调试阶段
      if (debugEnd && debugEnd >= startDate) {
        stats.debug.push(p);
      }
      
      // 其他阶段简化处理...
    });
    
    return stats;
  }
  
  /**
   * 解析时间范围
   * @private
   */
  _parseTimeRange(timeKey) {
    // 简化实现，实际可以更精确
    if (timeKey.includes('W')) {
      // 周
      return { startDate: new Date(), endDate: new Date() }; // 简化
    }
    // 月/日
    return { startDate: new Date(timeKey), endDate: new Date(timeKey) };
  }
  
  /**
   * 按阶段计算人力需求
   * @private
   */
  _calculateDemandByStage(stageStats, coefficients) {
    const demand = {};
    
    for (const [stage, projects] of Object.entries(stageStats)) {
      let total = 0;
      
      projects.forEach(p => {
        // 获取机型名称（从 process_name 推断）
        const machineType = this._inferMachineType(p.process_name);
        
        // 获取该机型在该阶段的人力系数
        const coeff = this._getCoefficient(coefficients, machineType, stage);
        
        total += coeff;
      });
      
      demand[stage] = Math.ceil(total);
    }
    
    return demand;
  }
  
  /**
   * 推断机型类型
   * @private
   */
  _inferMachineType(processName) {
    if (!processName) return 'default';
    
    const name = String(processName).toLowerCase();
    
    if (name.includes('焊接')) return '焊接机';
    if (name.includes('叠片')) return '叠片机';
    if (name.includes('清洗')) return '清洗机';
    if (name.includes('包装')) return '包装机';
    if (name.includes('注液')) return '注液机';
    
    return 'default';
  }
  
  /**
   * 获取人力系数
   * @private
   */
  _getCoefficient(coefficients, machineType, stage) {
    const typeConfig = coefficients[machineType] || coefficients['default'] || {};
    return typeConfig[stage] || 1.0;
  }
  
  /**
   * 获取机型系数
   * @private
   */
  async _getMachineCoefficients() {
    // 优先从缓存获取
    const cacheKey = 'machine_coefficients';
    const cached = this._getCache(cacheKey);
    if (cached) return cached;
    
    // 默认系数（简化版）
    const defaultCoeffs = {
      '焊接机': { design: 1, purchase: 1, machine: 1, elec: 1, debug: 1 },
      '叠片机': { design: 1.2, purchase: 1.1, machine: 1.3, elec: 1.2, debug: 1.4 },
      '清洗机': { design: 0.8, purchase: 0.9, machine: 0.8, elec: 0.8, debug: 0.9 },
      'default': { design: 1, purchase: 1, machine: 1, elec: 1, debug: 1 }
    };
    
    // 如果服务可用，获取真实数据
    if (this.machineTypeService) {
      try {
        const types = await this.machineTypeService.getAll();
        // 转换数据格式
        const coeffs = {};
        types.forEach(t => {
          coeffs[t.name] = t.coefficients || defaultCoeffs[t.name] || defaultCoeffs.default;
        });
        this._setCache(cacheKey, coeffs);
        return coeffs;
      } catch (e) {
        console.warn('[ManpowerCalculator] Failed to fetch machine types, using defaults');
      }
    }
    
    return defaultCoeffs;
  }
  
  /**
   * 获取现有人力
   * @private
   */
  async _getCurrentManpower(base, timeKey, granularity) {
    // 简化实现，实际应从 manpowerService 获取
    return {
      machine: 25,
      elec: 18,
      debug: 12,
      total: 55
    };
  }
  
  /**
   * 计算人力缺口
   * @private
   */
  _calculateGap(demand, current) {
    const gap = {};
    for (const stage of Object.keys(demand)) {
      gap[stage] = (current[stage] || 0) - demand[stage];
    }
    return gap;
  }
  
  /**
   * 计算产能利用率
   * @private
   */
  _calculateUtilization(demand, current) {
    const utilization = {};
    for (const stage of Object.keys(demand)) {
      const curr = current[stage] || 0;
      utilization[stage] = curr > 0 ? Math.round((demand[stage] / curr) * 100) : 0;
    }
    return utilization;
  }
  
  /**
   * 生成汇总统计
   * @private
   */
  _generateSummary(timeline) {
    if (timeline.length === 0) return null;
    
    const latest = timeline[timeline.length - 1];
    const peakDemand = Math.max(...timeline.map(t => t.totalDemand));
    
    return {
      currentDemand: latest.totalDemand,
      peakDemand,
      currentGap: latest.gap ? Object.values(latest.gap).reduce((a, b) => a + b, 0) : 0,
      avgUtilization: latest.utilization ? 
        Math.round(Object.values(latest.utilization).reduce((a, b) => a + b, 0) / Object.keys(latest.utilization).length) : 0
    };
  }
  
  // ==================== 缓存管理 ====================
  
  _getCache(key) {
    const item = this._cache.get(key);
    if (!item) return null;
    if (Date.now() - item.timestamp > this._cacheExpiry) {
      this._cache.delete(key);
      return null;
    }
    return item.data;
  }
  
  _setCache(key, data) {
    this._cache.set(key, { data, timestamp: Date.now() });
  }
  
  clearCache() {
    this._cache.clear();
  }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ManpowerCalculator;
}
