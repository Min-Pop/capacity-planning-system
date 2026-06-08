/**
 * BaseChart - 图表抽象基类
 * 
 * 设计模式：模板方法模式
 * 职责：定义图表生命周期和公共接口
 * 
 * 所有具体图表类型必须继承此类
 */

class BaseChart {
  /**
   * @param {Object} options - 配置选项
   * @param {string} options.id - 图表唯一ID
   * @param {HTMLElement} options.container - 容器元素
   * @param {ChartEngine} options.engine - 所属引擎
   * @param {Object} options.config - 图表配置
   */
  constructor(options = {}) {
    if (new.target === BaseChart) {
      throw new Error('[BaseChart] Cannot instantiate abstract class directly');
    }
    
    this.id = options.id || `chart-${Date.now()}`;
    this.container = options.container;
    this.engine = options.engine;
    this.config = this._initConfig(options.config || {});
    
    // ECharts 实例（延迟初始化）
    this._echartsInstance = null;
    
    // 当前数据
    this._data = null;
    
    // 当前状态
    this._state = {
      rendered: false,
      destroyed: false,
      loading: false
    };
    
    // 事件处理器
    this._eventHandlers = new Map();
    
    // 绑定 resize
    this._resizeHandler = this._debounce(() => this.resize(), 250);
    window.addEventListener('resize', this._resizeHandler);
  }
  
  /**
   * 初始化配置（子类可覆盖）
   * @protected
   */
  _initConfig(config) {
    return {
      // 通用图表配置
      title: config.title || '',
      subtitle: config.subtitle || '',
      theme: config.theme || 'dark',
      height: config.height || 300,
      animation: config.animation !== false,
      
      // 交互配置
      interactive: config.interactive !== false,
      clickable: config.clickable !== false,
      hoverable: config.hoverable !== false,
      
      // 数据映射配置
      dimension: config.dimension || null,  // 维度字段（X轴/分类）
      metrics: config.metrics || [],         // 指标字段（Y轴/数值）
      
      // 样式配置
      colors: config.colors || null,
      showLegend: config.showLegend !== false,
      showTooltip: config.showTooltip !== false,
      
      // 扩展配置
      ...config
    };
  }
  
  /**
   * 获取 ECharts 实例（延迟初始化）
   * @protected
   */
  _getEChartsInstance() {
    if (!this._echartsInstance && this.container) {
      if (typeof echarts === 'undefined') {
        throw new Error('[BaseChart] ECharts library not loaded');
      }
      
      this._echartsInstance = echarts.init(this.container, this.config.theme);
      
      // 绑定交互事件
      if (this.config.interactive) {
        this._bindInteractions();
      }
    }
    return this._echartsInstance;
  }
  
  /**
   * 渲染图表（模板方法）
   * @param {Object} data - 图表数据
   * @param {Object} params - 渲染参数
   * @returns {Promise}
   */
  async render(data, params = {}) {
    if (this._state.destroyed) {
      throw new Error(`[BaseChart] Chart ${this.id} has been destroyed`);
    }
    
    this._state.loading = true;
    this._data = data;
    
    try {
      // 1. 数据预处理（钩子）
      const processedData = await this._processData(data, params);
      
      // 2. 构建 ECharts 配置（必须由子类实现）
      const option = this._buildOption(processedData, params);
      
      // 3. 应用配置
      const chart = this._getEChartsInstance();
      chart.setOption(option, true);
      
      // 4. 后处理（钩子）
      await this._afterRender(processedData, params);
      
      this._state.rendered = true;
      this.emit('rendered', { data: processedData });
      
    } catch (error) {
      console.error(`[BaseChart] Render failed:`, error);
      this.emit('error', { error });
      throw error;
    } finally {
      this._state.loading = false;
    }
  }
  
  /**
   * 更新数据（增量更新）
   * @param {Object} newData - 新数据
   * @param {boolean} merge - 是否合并而非替换
   */
  update(newData, merge = false) {
    if (!this._state.rendered || this._state.destroyed) return;
    
    this._data = merge ? this._mergeData(this._data, newData) : newData;
    
    const option = this._buildOption(this._data);
    this._getEChartsInstance().setOption(option, !merge);
    
    this.emit('updated', { data: this._data });
  }
  
  /**
   * 调整大小
   */
  resize() {
    if (this._echartsInstance && !this._state.destroyed) {
      this._echartsInstance.resize();
      this.emit('resized');
    }
  }
  
  /**
   * 获取图表图片
   * @param {string} type - 图片格式
   */
  getImage(type = 'png') {
    if (!this._echartsInstance) return null;
    return this._echartsInstance.getDataURL({ type, pixelRatio: 2 });
  }
  
  /**
   * 导出数据
   */
  exportData() {
    return {
      id: this.id,
      config: this.config,
      data: this._data,
      timestamp: new Date().toISOString()
    };
  }
  
  /**
   * 销毁图表
   */
  destroy() {
    if (this._state.destroyed) return;
    
    // 移除事件监听
    window.removeEventListener('resize', this._resizeHandler);
    
    // 销毁 ECharts 实例
    if (this._echartsInstance) {
      this._echartsInstance.dispose();
      this._echartsInstance = null;
    }
    
    this._state.destroyed = true;
    this._state.rendered = false;
    
    this.emit('destroyed');
  }
  
  /**
   * 事件订阅
   * @param {string} event - 事件名
   * @param {Function} handler - 处理函数
   */
  on(event, handler) {
    if (!this._eventHandlers.has(event)) {
      this._eventHandlers.set(event, new Set());
    }
    this._eventHandlers.get(event).add(handler);
    return () => this.off(event, handler);
  }
  
  /**
   * 取消事件订阅
   */
  off(event, handler) {
    const handlers = this._eventHandlers.get(event);
    if (handlers) {
      handlers.delete(handler);
    }
  }
  
  /**
   * 触发事件
   */
  emit(event, data = {}) {
    const handlers = this._eventHandlers.get(event);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler({ ...data, chartId: this.id, chart: this });
        } catch (e) {
          console.error(`[BaseChart] Event handler error:`, e);
        }
      });
    }
  }
  
  /**
   * 获取当前状态
   */
  getState() {
    return { ...this._state };
  }
  
  /**
   * 获取当前数据
   */
  getData() {
    return this._data;
  }
  
  // ==================== 抽象方法（子类必须实现） ====================
  
  /**
   * 构建 ECharts 配置项（必须实现）
   * @abstract
   * @param {Object} data - 处理后的数据
   * @returns {Object} ECharts option
   */
  _buildOption(data) {
    throw new Error('[BaseChart] _buildOption must be implemented by subclass');
  }
  
  // ==================== 可选覆盖方法（钩子） ====================
  
  /**
   * 数据预处理（可选覆盖）
   * @protected
   */
  async _processData(data, params) {
    return data; // 默认不处理
  }
  
  /**
   * 渲染后处理（可选覆盖）
   * @protected
   */
  async _afterRender(data, params) {
    // 默认无操作
  }
  
  /**
   * 绑定交互事件（可选覆盖）
   * @protected
   */
  _bindInteractions() {
    const chart = this._echartsInstance;
    
    if (this.config.clickable) {
      chart.on('click', (params) => {
        this.emit('click', { params, data: this._data });
      });
    }
    
    if (this.config.hoverable) {
      chart.on('mouseover', (params) => {
        this.emit('hover', { params, data: this._data });
      });
    }
    
    // 图例选择事件
    chart.on('legendselectchanged', (params) => {
      this.emit('legendChange', { selected: params.selected });
    });
  }
  
  /**
   * 合并数据（可选覆盖）
   * @protected
   */
  _mergeData(oldData, newData) {
    return newData; // 默认直接替换
  }
  
  // ==================== 工具方法 ====================
  
  /**
   * 防抖函数
   * @private
   */
  _debounce(fn, delay) {
    let timer = null;
    return function(...args) {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = BaseChart;
}
