/**
 * AnalysisEngine - 多维度分析引擎（支持项目级系数）
 */

class AnalysisEngine {
  constructor() {
    // 阶段与人力类型配置（从后端获取）
    this.stageConfig = null;
    this.manpowerTypes = null;
    this.projectCoefficients = {};
  }

  /**
   * 加载阶段和人力类型配置
   */
  async loadStageConfig() {
    try {
      // 加载阶段定义
      const stagesRes = await fetch('/api/stage-manpower/stages');
      const stagesData = await stagesRes.json();
      if (stagesData.success) {
        this.stageConfig = {};
        stagesData.data.forEach(stage => {
          this.stageConfig[stage.code] = stage;
        });
      }

      // 加载人力类型
      const typesRes = await fetch('/api/stage-manpower/manpower-types');
      const typesData = await typesRes.json();
      if (typesData.success) {
        this.manpowerTypes = {};
        typesData.data.forEach(type => {
          this.manpowerTypes[type.code] = type;
        });
      }

      // 加载阶段-人力映射
      const mappingRes = await fetch('/api/stage-manpower/mapping');
      const mappingData = await mappingRes.json();
      if (mappingData.success) {
        this.stageManpowerMapping = {};
        mappingData.data.forEach(item => {
          this.stageManpowerMapping[item.stage.code] = item.manpowerTypes.map(t => t.code);
        });
      }
    } catch (e) {
      console.error('加载阶段配置失败:', e);
      // 使用默认配置
      this.useDefaultConfig();
    }
  }

  /**
   * 使用默认配置
   */
  useDefaultConfig() {
    this.stageConfig = {
      design: { name: '设计', code: 'design' },
      purchase: { name: '采购', code: 'purchase' },
      machine_install: { name: '机装', code: 'machine_install' },
      elec_install: { name: '电装', code: 'elec_install' },
      debug: { name: '调试', code: 'debug' },
      ship: { name: '出货', code: 'ship' }
    };

    this.manpowerTypes = {
      rd_mechanical: { name: '研发机械人力', code: 'rd_mechanical', defaultCoefficient: 1.0 },
      rd_electrical: { name: '研发电气人力', code: 'rd_electrical', defaultCoefficient: 1.0 },
      machine_worker: { name: '机装人力', code: 'machine_worker', defaultCoefficient: 1.2 },
      elec_worker: { name: '电装人力', code: 'elec_worker', defaultCoefficient: 1.0 },
      debugger: { name: '调试人力', code: 'debugger', defaultCoefficient: 0.8 },
      ship_worker: { name: '出货人力', code: 'ship_worker', defaultCoefficient: 0.3 }
    };

    this.stageManpowerMapping = {
      design: ['rd_mechanical', 'rd_electrical'],
      purchase: [],
      machine_install: ['machine_worker'],
      elec_install: ['elec_worker', 'rd_electrical'],
      debug: ['debugger', 'rd_mechanical', 'rd_electrical'],
      ship: ['ship_worker']
    };
  }

  /**
   * 加载项目系数配置
   */
  async loadProjectCoefficient(projectId) {
    if (this.projectCoefficients[projectId]) {
      return this.projectCoefficients[projectId];
    }

    try {
      const res = await fetch(`/api/stage-manpower/project-coefficients/${projectId}`);
      const data = await res.json();
      if (data.success && data.hasConfig) {
        this.projectCoefficients[projectId] = data.data;
        return data.data;
      }
    } catch (e) {
      console.error(`加载项目${projectId}系数失败:`, e);
    }
    return null;
  }

  /**
   * 获取有效系数（项目级 > 默认值）
   */
  getEffectiveCoefficient(projectId, stage, manpowerType) {
    // 1. 优先使用项目级系数
    const projectCoef = this.projectCoefficients[projectId];
    if (projectCoef?.coefficients?.[stage]?.[manpowerType]) {
      return projectCoef.coefficients[stage][manpowerType];
    }

    // 2. 使用人力类型默认值
    const mpType = this.manpowerTypes?.[manpowerType];
    if (mpType) {
      return mpType.defaultCoefficient;
    }

    return 1.0;
  }

  /**
   * 执行分析（增强版，支持多阶段多人力类型）
   */
  async analyze(config, projects, filters = {}) {
    // 确保配置已加载
    if (!this.stageConfig) {
      await this.loadStageConfig();
    }

    const { dimensions, metrics } = config;

    // 1. 筛选项目
    const filtered = this._applyFilters(projects, filters);

    // 2. 加载项目系数
    for (const project of filtered) {
      await this.loadProjectCoefficient(project.id);
    }

    // 3. 计算各阶段各人力类型的需求
    const enriched = filtered.map(project => {
      const stageDemands = this._calculateProjectStageDemands(project, filters.stage);
      return {
        ...project,
        stageDemands,
        totalDemand: Object.values(stageDemands).reduce((sum, s) => sum + s.total, 0)
      };
    });

    // 4. 多维度分组聚合
    const grouped = this._groupByDimensions(enriched, dimensions);

    // 5. 计算指标（按人力类型细分）
    const results = Object.entries(grouped).map(([key, items]) => {
      const dimensionValues = this._parseKey(key, dimensions);
      const metricValues = this._calculateMetricsByManpowerType(items, metrics);

      return {
        ...dimensionValues,
        ...metricValues,
        _items: items,
        _count: items.length
      };
    });

    return results;
  }

  /**
   * 计算项目各阶段各人力类型的需求
   */
  _calculateProjectStageDemands(project, filterStage) {
    const demands = {};
    const quantity = project.quantity || 1;

    // 如果指定了阶段，只计算该阶段
    const stagesToCalc = filterStage && filterStage !== 'all'
      ? [filterStage]
      : Object.keys(this.stageManpowerMapping || {});

    for (const stage of stagesToCalc) {
      const manpowerTypes = this.stageManpowerMapping?.[stage] || [];
      if (manpowerTypes.length === 0) continue;

      demands[stage] = {
        stageName: this.stageConfig?.[stage]?.name || stage,
        types: {},
        total: 0
      };

      for (const mpType of manpowerTypes) {
        const coefficient = this.getEffectiveCoefficient(project.id, stage, mpType);
        const demand = quantity * coefficient;

        demands[stage].types[mpType] = {
          name: this.manpowerTypes?.[mpType]?.name || mpType,
          coefficient: coefficient,
          demand: demand
        };
        demands[stage].total += demand;
      }
    }

    return demands;
  }

  /**
   * 应用筛选条件
   */
  _applyFilters(projects, filters) {
    return projects.filter(p => {
      // 基地筛选
      if (filters.base && filters.base !== 'all') {
        const base = p.base || '';
        if (filters.base === '惠州' && !base.includes('惠州')) return false;
        if (filters.base === '溧阳' && !base.includes('溧阳')) return false;
      }

      // 阶段筛选（检查项目是否在该阶段）
      if (filters.stage && filters.stage !== 'all') {
        const stage = this._calculateStage(p);
        if (stage !== filters.stage) return false;
      }

      // 状态筛选
      if (filters.status && filters.status !== 'all') {
        const status = this._calculateStatus(p);
        if (status !== filters.status) return false;
      }

      // 周次筛选
      if (filters.week && filters.week !== 'all') {
        if (p.week_number !== filters.week) return false;
      }

      return true;
    });
  }

  /**
   * 计算项目当前阶段
   */
  _calculateStage(project) {
    const now = new Date();

    if (project.debug_start) {
      const start = new Date(project.debug_start);
      const end = project.debug_end ? new Date(project.debug_end) : null;
      if (start <= now && (!end || end > now)) return 'debug';
      if (end && end <= now) return 'debug_complete';
    }

    if (project.elec_install_start) {
      const start = new Date(project.elec_install_start);
      const end = project.elec_install_end ? new Date(project.elec_install_end) : null;
      if (start <= now && (!end || end > now)) return 'elec_install';
      if (end && end <= now) return 'elec_complete';
    }

    if (project.machine_install_start) {
      const start = new Date(project.machine_install_start);
      const end = project.machine_install_end ? new Date(project.machine_install_end) : null;
      if (start <= now && (!end || end > now)) return 'machine_install';
      if (end && end <= now) return 'machine_complete';
    }

    if (project.material_issue_start) {
      const date = new Date(project.material_issue_start);
      if (date <= now) return 'material';
    }

    if (project.purchase_end) {
      const date = new Date(project.purchase_end);
      if (date > now) return 'purchase';
    }

    return 'design';
  }

  /**
   * 计算项目状态
   */
  _calculateStatus(project) {
    const stage = this._calculateStage(project);
    if (stage.endsWith('_complete')) return 'complete';
    if (['design', 'purchase', 'material'].includes(stage)) return 'not_started';
    return 'ongoing';
  }

  /**
   * 多维度分组
   */
  _groupByDimensions(items, dimensions) {
    return items.reduce((groups, item) => {
      const keyParts = dimensions.map(dim => {
        if (dim === 'machine_type') {
          return this._matchMachineType(item.process_name);
        }
        return item[dim] || '未知';
      });
      const key = keyParts.join('|');

      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
      return groups;
    }, {});
  }

  /**
   * 解析分组key
   */
  _parseKey(key, dimensions) {
    const values = key.split('|');
    const result = {};
    dimensions.forEach((dim, index) => {
      result[dim] = values[index] || '未知';
    });
    return result;
  }

  /**
   * 按人力类型计算指标
   */
  _calculateMetricsByManpowerType(items, metrics) {
    const result = {};

    // 按人力类型聚合需求
    const manpowerDemands = {};

    for (const item of items) {
      for (const [stage, stageData] of Object.entries(item.stageDemands || {})) {
        for (const [mpType, typeData] of Object.entries(stageData.types || {})) {
          const key = `${stage}_${mpType}`;
          if (!manpowerDemands[key]) {
            manpowerDemands[key] = {
              stage: stage,
              type: mpType,
              typeName: typeData.name,
              totalDemand: 0,
              projects: []
            };
          }
          manpowerDemands[key].totalDemand += typeData.demand;
          manpowerDemands[key].projects.push(item.id);
        }
      }
    }

    // 计算各指标
    for (const metric of metrics) {
      switch (metric.name) {
        case 'project_count':
          result[metric.name] = items.length;
          break;

        case 'manpower_demand':
          // 总人力需求（所有类型合计）
          result[metric.name] = parseFloat(
            Object.values(manpowerDemands).reduce((sum, d) => sum + d.totalDemand, 0).toFixed(2)
          );
          break;

        case 'total_quantity':
          result[metric.name] = items.reduce((sum, item) => sum + (item.quantity || 1), 0);
          break;

        default:
          // 特定人力类型的需求，如 machine_worker_demand
          if (metric.name.endsWith('_demand')) {
            const mpType = metric.name.replace('_demand', '');
            const demand = Object.values(manpowerDemands)
              .filter(d => d.type === mpType)
              .reduce((sum, d) => sum + d.totalDemand, 0);
            result[metric.name] = parseFloat(demand.toFixed(2));
          }
      }
    }

    // 添加各人力类型的细分数据（用于下钻）
    result._manpowerBreakdown = manpowerDemands;

    return result;
  }

  /**
   * 匹配机型类型
   */
  _matchMachineType(processName) {
    if (!processName) return '其他';
    const name = String(processName).toLowerCase();

    if (name.includes('超声')) return '超声波';
    if (name.includes('转接片') || name.includes('正负极') || name.includes('扣支架')) return '转接片';
    if (name.includes('顶盖') || name.includes('顶盖焊')) return '顶盖焊';
    if (name.includes('密封') || name.includes('密封钉')) return '密封钉';
    if (name.includes('焊接')) return '焊接机';
    if (name.includes('叠片')) return '叠片机';
    if (name.includes('清洗')) return '清洗机';
    if (name.includes('包装')) return '包装机';
    if (name.includes('注液')) return '注液机';

    return '其他';
  }

  /**
   * 生成透视表（保持兼容）
   */
  generatePivot(data, rowDim, colDim, valueField) {
    const rowValues = [...new Set(data.map(d => d[rowDim]))].sort();
    const colValues = [...new Set(data.map(d => d[colDim]))].sort();

    const matrix = rowValues.map(row => {
      const rowData = { [rowDim]: row };

      colValues.forEach(col => {
        const cell = data.find(d => d[rowDim] === row && d[colDim] === col);
        rowData[col] = cell ? (cell[valueField] || 0) : 0;
      });

      rowData._total = colValues.reduce((sum, col) => sum + (rowData[col] || 0), 0);
      return rowData;
    });

    const totalRow = { [rowDim]: '合计' };
    colValues.forEach(col => {
      totalRow[col] = matrix.reduce((sum, row) => sum + (row[col] || 0), 0);
    });
    totalRow._total = matrix.reduce((sum, row) => sum + (row._total || 0), 0);
    matrix.push(totalRow);

    return { rows: rowValues, columns: colValues, data: matrix, rowDim, colDim, valueField };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AnalysisEngine;
}
