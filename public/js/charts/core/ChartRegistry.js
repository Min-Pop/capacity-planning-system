/**
 * ChartRegistry - 图表类型注册中心
 * 
 * 设计模式：注册表模式 + 工厂模式
 * 职责：管理所有可用的图表类型，提供统一的创建入口
 */

class ChartRegistry {
  constructor() {
    // 图表类型映射表
    this._types = new Map();
    
    // 图表元数据
    this._metadata = new Map();
    
    // 默认配置模板
    this._templates = new Map();
  }
  
  /**
   * 注册图表类型
   * @param {string} type - 图表类型标识
   * @param {Class} ChartClass - 图表类（必须继承 BaseChart）
   * @param {Object} metadata - 图表元数据
   * @param {Object} template - 默认配置模板
   */
  register(type, ChartClass, metadata = {}, template = {}) {
    if (this._types.has(type)) {
      console.warn(`[ChartRegistry] Type "${type}" is already registered, overwriting`);
    }
    
    // 验证 ChartClass 是否继承 BaseChart
    if (!(ChartClass.prototype instanceof BaseChart)) {
      throw new Error(`[ChartRegistry] ChartClass must extend BaseChart`);
    }
    
    this._types.set(type, ChartClass);
    this._metadata.set(type, {
      name: metadata.name || type,
      description: metadata.description || '',
      category: metadata.category || 'basic',
      icon: metadata.icon || '📊',
      supports: metadata.supports || [],
      ...metadata
    });
    this._templates.set(type, template);
    
    console.log(`[ChartRegistry] Registered chart type: ${type}`);
  }
  
  /**
   * 获取图表类
   * @param {string} type - 图表类型
   * @returns {Class} 图表类
   */
  get(type) {
    return this._types.get(type);
  }
  
  /**
   * 获取图表元数据
   * @param {string} type - 图表类型
   */
  getMetadata(type) {
    return this._metadata.get(type);
  }
  
  /**
   * 获取默认模板
   * @param {string} type - 图表类型
   */
  getTemplate(type) {
    return this._templates.get(type) || {};
  }
  
  /**
   * 创建图表实例
   * @param {string} type - 图表类型
   * @param {Object} options - 实例化参数
   * @returns {BaseChart} 图表实例
   */
  create(type, options) {
    const ChartClass = this._types.get(type);
    if (!ChartClass) {
      throw new Error(`[ChartRegistry] Unknown chart type: "${type}". ` +
        `Available types: ${this.getAllTypes().join(', ')}`);
    }
    
    // 合并默认模板和传入配置
    const template = this._templates.get(type) || {};
    const mergedOptions = this._deepMerge(template, options);
    
    return new ChartClass(mergedOptions);
  }
  
  /**
   * 检查类型是否已注册
   * @param {string} type - 图表类型
   */
  has(type) {
    return this._types.has(type);
  }
  
  /**
   * 获取所有已注册的图表类型
   */
  getAllTypes() {
    return Array.from(this._types.keys());
  }
  
  /**
   * 按分类获取图表类型
   * @param {string} category - 分类名称
   */
  getByCategory(category) {
    const result = [];
    this._metadata.forEach((meta, type) => {
      if (meta.category === category) {
        result.push({ type, ...meta });
      }
    });
    return result;
  }
  
  /**
   * 获取支持的图表类型（根据数据特征）
   * @param {Object} dataCharacteristics - 数据特征
   */
  getSupportedTypes(dataCharacteristics) {
    const supported = [];
    this._metadata.forEach((meta, type) => {
      const supports = meta.supports || [];
      const isSupported = supports.every(req => {
        // 简单匹配，实际可以更复杂
        return dataCharacteristics[req] !== undefined;
      });
      if (isSupported) {
        supported.push({ type, ...meta });
      }
    });
    return supported;
  }
  
  /**
   * 注销图表类型
   * @param {string} type - 图表类型
   */
  unregister(type) {
    this._types.delete(type);
    this._metadata.delete(type);
    this._templates.delete(type);
  }
  
  /**
   * 清空所有注册
   */
  clear() {
    this._types.clear();
    this._metadata.clear();
    this._templates.clear();
  }
  
  /**
   * 深度合并对象
   * @private
   */
  _deepMerge(target, source) {
    const result = { ...target };
    for (const key in source) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = this._deepMerge(result[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }
    return result;
  }
}

// 创建全局注册表实例
const chartRegistry = new ChartRegistry();

// 便捷访问方式
ChartRegistry.getInstance = function() {
  return chartRegistry;
};

ChartRegistry.register = function(type, ChartClass, metadata, template) {
  return chartRegistry.register(type, ChartClass, metadata, template);
};

ChartRegistry.create = function(type, options) {
  return chartRegistry.create(type, options);
};

ChartRegistry.get = function(type) {
  return chartRegistry.get(type);
};

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ChartRegistry, chartRegistry };
}
