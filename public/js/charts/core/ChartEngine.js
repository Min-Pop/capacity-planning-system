/**
 * ChartEngine - 图表引擎核心
 * 职责：图表生命周期管理、事件协调、渲染调度
 * 
 * 设计模式：门面模式 + 观察者模式
 */

class ChartEngine {
  constructor(options = {}) {
    this.container = options.container;
    this.dataSource = options.dataSource;
    this.calculator = options.calculator;
    
    // 图表实例缓存
    this.charts = new Map();
    
    // 事件总线
    this.eventBus = new EventTarget();
    
    // 全局配置
    this.config = {
      theme: options.theme || 'dark',
      defaultChartType: options.defaultChartType || 'bar',
      animation: options.animation !== false,
      ...options.config
    };
    
    // 状态管理
    this.state = {
      loading: false,
      error: null,
      lastUpdate: null
    };
  }
  
  /**
   * 创建图表
   * @param {string} chartId - 图表唯一标识
   * @param {Object} chartConfig - 图表配置
   * @returns {ChartInstance} 图表实例
   */
  create(chartId, chartConfig) {
    if (this.charts.has(chartId)) {
      console.warn(`[ChartEngine] Chart ${chartId} already exists, destroying old instance`);
      this.destroy(chartId);
    }
    
    // 获取图表类型类
    const ChartType = ChartRegistry.get(chartConfig.type);
    if (!ChartType) {
      throw new Error(`[ChartEngine] Unknown chart type: ${chartConfig.type}`);
    }
    
    // 创建图表实例
    const instance = new ChartType({
      id: chartId,
      container: this._getContainer(chartConfig.container),
      engine: this,
      config: { ...this.config, ...chartConfig }
    });
    
    // 缓存实例
    this.charts.set(chartId, instance);
    
    // 绑定事件
    this._bindEvents(instance);
    
    this.emit('chart:created', { chartId, instance });
    
    return instance;
  }
  
  /**
   * 渲染图表（异步）
   * @param {string} chartId - 图表ID
   * @param {Object} data - 直接传入的数据（可选）
   * @param {Object} params - 渲染参数（筛选条件等）
   */
  async render(chartId, data = null, params = {}) {
    const instance = this.charts.get(chartId);
    if (!instance) {
      throw new Error(`[ChartEngine] Chart ${chartId} not found`);
    }
    
    this.state.loading = true;
    this.emit('chart:loading', { chartId });
    
    try {
      let computedData = data;
      
      // 如果没有直接传入数据，且配置了 dataSource，则从数据源获取
      if (!data && this.dataSource) {
        // 1. 获取原始数据
        const rawData = await this.dataSource.fetch(params);
        
        // 2. 数据转换（适配器）
        const adapter = instance.getAdapter?.() || this.dataSource.getDefaultAdapter?.();
        computedData = adapter ? adapter.transform(rawData) : rawData;
      }
      
      // 3. 数据计算（如果需要）
      if (this.calculator && instance.config.needsCalculation !== false) {
        computedData = await this.calculator.calculate(computedData, instance.config.calculationType);
      }
      
      // 4. 渲染
      await instance.render(computedData, params);
      
      this.state.lastUpdate = new Date();
      this.emit('chart:rendered', { chartId, data: computedData });
      
    } catch (error) {
      this.state.error = error;
      console.error(`[ChartEngine] Failed to render chart ${chartId}:`, error);
      this.emit('chart:error', { chartId, error });
      throw error;
    } finally {
      this.state.loading = false;
    }
  }
  
  /**
   * 更新图表数据
   * @param {string} chartId - 图表ID
   * @param {Object} newData - 新数据
   */
  update(chartId, newData) {
    const instance = this.charts.get(chartId);
    if (!instance) return;
    
    instance.update(newData);
    this.emit('chart:updated', { chartId, data: newData });
  }
  
  /**
   * 销毁图表
   * @param {string} chartId - 图表ID
   */
  destroy(chartId) {
    const instance = this.charts.get(chartId);
    if (!instance) return;
    
    instance.destroy();
    this.charts.delete(chartId);
    this.emit('chart:destroyed', { chartId });
  }
  
  /**
   * 销毁所有图表
   */
  destroyAll() {
    this.charts.forEach((instance, chartId) => {
      this.destroy(chartId);
    });
  }
  
  /**
   * 获取图表实例
   */
  get(chartId) {
    return this.charts.get(chartId);
  }
  
  /**
   * 获取所有图表实例
   */
  getAll() {
    return Array.from(this.charts.values());
  }
  
  /**
   * 事件订阅
   */
  on(event, handler) {
    this.eventBus.addEventListener(event, handler);
    return () => this.off(event, handler);
  }
  
  /**
   * 事件取消订阅
   */
  off(event, handler) {
    this.eventBus.removeEventListener(event, handler);
  }
  
  /**
   * 触发事件
   */
  emit(event, data) {
    this.eventBus.dispatchEvent(new CustomEvent(event, { detail: data }));
  }
  
  /**
   * 获取容器元素
   * @private
   */
  _getContainer(containerSelector) {
    if (typeof containerSelector === 'string') {
      return document.querySelector(containerSelector);
    }
    return containerSelector || document.getElementById(this.container);
  }
  
  /**
   * 绑定图表事件
   * @private
   */
  _bindEvents(instance) {
    // 图表交互事件透传
    instance.on?.('click', (e) => this.emit('chart:click', { chartId: instance.id, ...e }));
    instance.on?.('hover', (e) => this.emit('chart:hover', { chartId: instance.id, ...e }));
    instance.on?.('select', (e) => this.emit('chart:select', { chartId: instance.id, ...e }));
  }
}

// 全局图表引擎实例（单例）
let globalEngine = null;

ChartEngine.getInstance = function(options) {
  if (!globalEngine) {
    globalEngine = new ChartEngine(options);
  }
  return globalEngine;
};

ChartEngine.resetInstance = function() {
  if (globalEngine) {
    globalEngine.destroyAll();
    globalEngine = null;
  }
};

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ChartEngine;
}
