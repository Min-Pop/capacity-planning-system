/**
 * ChartDefinitionRegistry - 图表定义注册表
 * 预定义所有可用的图表模板
 */

class ChartDefinitionRegistry {
  constructor() {
    this._definitions = new Map();
    this._categories = new Map();
    this._initDefaults();
  }
  
  register(id, def) {
    const fullDef = {
      id,
      name: def.name || id,
      description: def.description || '',
      icon: def.icon || '📊',
      category: def.category || 'general',
      dataSource: { type: 'projects', weekRange: 'current', ...def.dataSource },
      chartType: def.chartType || 'pie',
      metrics: def.metrics || [],
      calculation: { type: null, ...def.calculation },
      display: { title: def.name, subtitle: '', ...def.display }
    };
    
    this._definitions.set(id, fullDef);
    const cat = fullDef.category;
    if (!this._categories.has(cat)) this._categories.set(cat, []);
    this._categories.get(cat).push(id);
  }
  
  get(id) { return this._clone(this._definitions.get(id)); }
  getAll() { return Array.from(this._definitions.values()).map(d => this._clone(d)); }
  getByCategory(cat) { return (this._categories.get(cat) || []).map(id => this.get(id)); }
  getCategories() { return Array.from(this._categories.keys()); }
  
  createConfig(id, overrides = {}) {
    const def = this.get(id);
    if (!def) throw new Error(`Definition "${id}" not found`);
    return this._merge(def, overrides);
  }
  
  _initDefaults() {
    // 阶段分布
    this.register('stage-pie', {
      name: '项目阶段分布', icon: '🥧', category: 'stage',
      chartType: 'pie', calculation: { type: 'stageDistribution' },
      display: { title: '项目阶段分布', subtitle: '各阶段项目数量占比' }
    });
    
    // 惠州人力
    this.register('hz-machine', { name: '惠州-机装', icon: '🔩', category: 'manpower-hz', chartType: 'mixed', calculation: { type: 'manpower', stage: 'machine' }, display: { title: '惠州机装人力' } });
    this.register('hz-elec', { name: '惠州-电装', icon: '⚡', category: 'manpower-hz', chartType: 'mixed', calculation: { type: 'manpower', stage: 'elec' }, display: { title: '惠州电装人力' } });
    this.register('hz-debug', { name: '惠州-调试', icon: '🔧', category: 'manpower-hz', chartType: 'mixed', calculation: { type: 'manpower', stage: 'debug' }, display: { title: '惠州调试人力' } });
    
    // 溧阳人力
    this.register('ly-machine', { name: '溧阳-机装', icon: '🔩', category: 'manpower-ly', chartType: 'mixed', calculation: { type: 'manpower', stage: 'machine' }, display: { title: '溧阳机装人力' } });
    this.register('ly-elec', { name: '溧阳-电装', icon: '⚡', category: 'manpower-ly', chartType: 'mixed', calculation: { type: 'manpower', stage: 'elec' }, display: { title: '溧阳电装人力' } });
    this.register('ly-debug', { name: '溧阳-调试', icon: '🔧', category: 'manpower-ly', chartType: 'mixed', calculation: { type: 'manpower', stage: 'debug' }, display: { title: '溧阳调试人力' } });
    
    // 汇总类
    this.register('manpower-total', { name: '人力需求汇总', icon: '👥', category: 'summary', chartType: 'mixed', calculation: { type: 'manpowerTotal' }, display: { title: '总人力需求对比' } });
    this.register('manpower-gap', { name: '人力缺口', icon: '⚠️', category: 'summary', chartType: 'bar', calculation: { type: 'manpowerGap' }, display: { title: '人力缺口分析' } });
    this.register('utilization', { name: '人力利用率', icon: '📈', category: 'summary', chartType: 'gauge', calculation: { type: 'utilization' }, display: { title: '产能利用率' } });
  }
  
  _clone(obj) { return JSON.parse(JSON.stringify(obj)); }
  _merge(target, source) {
    const result = this._clone(target);
    for (const key in source) {
      if (typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = { ...result[key], ...source[key] };
      } else {
        result[key] = source[key];
      }
    }
    return result;
  }
}

const chartDefinitions = new ChartDefinitionRegistry();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ChartDefinitionRegistry, chartDefinitions };
}
