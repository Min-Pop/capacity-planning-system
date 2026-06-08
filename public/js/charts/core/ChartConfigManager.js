/**
 * ChartConfigManager - 图表配置管理器
 * 
 * 职责：管理用户保存的图表配置（CRUD + 持久化）
 */

class ChartConfigManager {
  constructor(options = {}) {
    this.storageKey = options.storageKey || 'chart_configs_v1';
    this.definitions = options.definitions || chartDefinitions;
    this._cache = null;
  }
  
  /**
   * 获取所有配置
   */
  getAll() {
    if (this._cache) return this._cache;
    const data = localStorage.getItem(this.storageKey);
    this._cache = data ? JSON.parse(data) : [];
    return this._cache;
  }
  
  /**
   * 获取单个配置
   */
  get(id) {
    return this.getAll().find(c => c.id === id);
  }
  
  /**
   * 基于定义创建新配置
   */
  createFromDefinition(defId, customConfig = {}) {
    const definition = this.definitions.get(defId);
    if (!definition) throw new Error(`Definition "${defId}" not found`);
    
    const config = {
      id: `chart_${Date.now()}`,
      definitionId: defId,
      name: customConfig.name || definition.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      // 用户自定义配置
      dataSource: { ...definition.dataSource, ...customConfig.dataSource },
      display: { ...definition.display, ...customConfig.display },
      filters: { ...definition.filters, ...customConfig.filters },
      // 保留对定义的引用
      _definition: definition
    };
    
    return config;
  }
  
  /**
   * 保存配置
   */
  save(config) {
    const configs = this.getAll();
    const index = configs.findIndex(c => c.id === config.id);
    
    config.updatedAt = new Date().toISOString();
    
    if (index >= 0) {
      configs[index] = config;
    } else {
      configs.push(config);
    }
    
    this._persist(configs);
    return config;
  }
  
  /**
   * 更新配置
   */
  update(id, updates) {
    const config = this.get(id);
    if (!config) return null;
    
    const updated = { ...config, ...updates, id, updatedAt: new Date().toISOString() };
    return this.save(updated);
  }
  
  /**
   * 删除配置
   */
  delete(id) {
    const configs = this.getAll().filter(c => c.id !== id);
    this._persist(configs);
    return true;
  }
  
  /**
   * 排序配置
   */
  reorder(orderedIds) {
    const configs = this.getAll();
    const sorted = orderedIds.map(id => configs.find(c => c.id === id)).filter(Boolean);
    this._persist(sorted);
  }
  
  /**
   * 复制配置
   */
  duplicate(id) {
    const config = this.get(id);
    if (!config) return null;
    
    const copy = {
      ...this.definitions._clone(config),
      id: `chart_${Date.now()}`,
      name: `${config.name} (复制)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    return this.save(copy);
  }
  
  /**
   * 导出配置
   */
  export(id) {
    const config = this.get(id);
    return config ? JSON.stringify(config, null, 2) : null;
  }
  
  /**
   * 导入配置
   */
  import(jsonStr) {
    try {
      const config = JSON.parse(jsonStr);
      config.id = `chart_${Date.now()}`;
      return this.save(config);
    } catch (e) {
      console.error('Import failed:', e);
      return null;
    }
  }
  
  /**
   * 重置为默认
   */
  resetToDefaults() {
    const defaults = [
      this.createFromDefinition('stage-pie', { name: '项目阶段分布' }),
      this.createFromDefinition('hz-machine', { name: '惠州机装人力' }),
      this.createFromDefinition('ly-machine', { name: '溧阳机装人力' })
    ];
    this._persist(defaults);
    return defaults;
  }
  
  /**
   * 持久化
   * @private
   */
  _persist(configs) {
    this._cache = configs;
    localStorage.setItem(this.storageKey, JSON.stringify(configs));
  }
  
  /**
   * 清空缓存
   */
  clearCache() {
    this._cache = null;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ChartConfigManager;
}
