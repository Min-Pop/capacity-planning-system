/**
 * Chart System Entry Point
 * 
 * 图表系统统一入口
 * 使用方式：
 *   import { ChartSystem } from './charts/index.js';
 *   const system = new ChartSystem({ container: '#chart' });
 *   system.createPieChart('stage-dist', { title: '阶段分布' });
 */

// 核心组件
// const ChartEngine = require('./core/ChartEngine.js');  // 加载时通过 script 标签引入
// const ChartRegistry = require('./core/ChartRegistry.js');
// const BaseChart = require('./core/BaseChart.js');

// 图表类型
// const PieChart = require('./types/PieChart.js');
// const MixedChart = require('./types/MixedChart.js');

// 计算器
// const ManpowerCalculator = require('./calculators/ManpowerCalculator.js');

// 适配器
// const ProjectAdapter = require('./adapters/ProjectAdapter.js');

/**
 * ChartSystem - 图表系统外观类
 * 简化使用接口，封装底层复杂性
 */
class ChartSystem {
  constructor(options = {}) {
    this.engine = new ChartEngine({
      container: options.container,
      theme: options.theme || 'dark'
    });
    
    this.calculator = new ManpowerCalculator({
      machineTypeService: options.machineTypeService
    });
    
    this.adapter = new ProjectAdapter();
    
    // 存储创建的图表
    this.charts = new Map();
  }
  
  /**
   * 创建阶段分布饼图
   */
  createStagePieChart(chartId, config = {}) {
    const chart = this.engine.create(chartId, {
      type: 'pie',
      container: config.container,
      title: config.title || '项目阶段分布',
      subtitle: config.subtitle,
      colorMap: {
        '设计中': '#64748b',
        '采购中': '#f59e0b',
        '待发料': '#8b5cf6',
        '机装中': '#38bdf8',
        '电装中': '#0ea5e9',
        '调试中': '#a855f7',
        'FAT中': '#ec4899',
        '待发货': '#10b981',
        '已发货': '#059669'
      },
      ...config
    });
    
    this.charts.set(chartId, chart);
    return chart;
  }
  
  /**
   * 创建人力对比混合图
   */
  createManpowerMixedChart(chartId, config = {}) {
    const chart = this.engine.create(chartId, {
      type: 'mixed',
      container: config.container,
      title: config.title || '人力需求 vs 现有人力',
      subtitle: config.subtitle,
      seriesTypes: {
        '需求人力': 'bar',
        '现有人力': 'line',
        ...config.seriesTypes
      },
      leftAxisName: config.leftAxisName || '需求人力',
      rightAxisName: config.rightAxisName || '现有人力',
      bar: {
        width: '50%'
      },
      line: {
        smooth: true,
        symbolSize: 8,
        areaStyle: { opacity: 0.1 }
      },
      ...config
    });
    
    this.charts.set(chartId, chart);
    return chart;
  }
  
  /**
   * 渲染图表
   */
  async render(chartId, data, params = {}) {
    return this.engine.render(chartId, data, params);
  }
  
  /**
   * 计算并渲染人力分析
   */
  async renderManpowerAnalysis(chartId, projects, options = {}) {
    // 1. 计算人力需求
    const calcResult = await this.calculator.calculate(projects, {
      granularity: options.granularity || 'week',
      includeComparison: true,
      ...options
    });
    
    // 2. 转换为图表数据格式
    const chartData = this._convertToMixedChartData(calcResult.timeline);
    
    // 3. 渲染
    return this.render(chartId, chartData);
  }
  
  /**
   * 渲染阶段分布
   */
  async renderStageDistribution(chartId, projects) {
    // 1. 适配数据
    const adapted = this.adapter.transform(projects);
    
    // 2. 渲染
    return this.render(chartId, adapted.byStage);
  }
  
  /**
   * 转换计算结果为混合图数据
   * @private
   */
  _convertToMixedChartData(timeline) {
    return {
      categories: timeline.map(t => t.time),
      series: [
        {
          name: '需求人力',
          data: timeline.map(t => t.totalDemand)
        },
        {
          name: '现有人力',
          data: timeline.map(t => t.currentManpower?.total || 0)
        }
      ]
    };
  }
  
  /**
   * 销毁图表
   */
  destroy(chartId) {
    this.engine.destroy(chartId);
    this.charts.delete(chartId);
  }
  
  /**
   * 销毁所有图表
   */
  destroyAll() {
    this.engine.destroyAll();
    this.charts.clear();
  }
  
  /**
   * 获取图表实例
   */
  get(chartId) {
    return this.engine.get(chartId);
  }
}

// 导出到全局
window.ChartSystem = ChartSystem;
window.ChartEngine = ChartEngine;
window.ChartRegistry = chartRegistry;
window.BaseChart = BaseChart;

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ChartSystem, ChartEngine, ChartRegistry, BaseChart };
}
