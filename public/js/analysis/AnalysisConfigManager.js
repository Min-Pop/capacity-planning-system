/**
 * AnalysisConfigManager - 多维度分析配置管理器
 * 
 * 管理分析定义的CRUD和持久化
 * 支持维度：基地/机型/阶段/部门(预留)/组别(预留)
 */

class AnalysisConfigManager {
    constructor(storageKey = 'analysis_configs_v1') {
        this.storageKey = storageKey;
        this._cache = null;
        this._defaultConfigs = this._createDefaultConfigs();
    }

    /**
     * 创建默认分析配置
     */
    _createDefaultConfigs() {
        return [
            {
                id: 'analysis_manpower_base_type',
                name: '人力需求-按基地机型',
                description: '统计各基地各机型在各阶段的人力需求',
                category: 'manpower',
                
                // 维度配置
                dimensions: ['base', 'machine_type', 'stage'],
                dimensionLabels: {
                    base: '基地',
                    machine_type: '机型',
                    stage: '阶段',
                    department: '部门',  // 预留
                    team: '组别'         // 预留
                },
                
                // 指标配置
                metrics: [
                    {
                        name: 'project_count',
                        label: '项目数',
                        type: 'count',
                        formula: 'count(*)',
                        default: true
                    },
                    {
                        name: 'manpower_demand',
                        label: '需求人力',
                        type: 'sum',
                        formula: 'quantity * coefficient',
                        decimals: 1,
                        default: true
                    },
                    {
                        name: 'total_quantity',
                        label: '设备台数',
                        type: 'sum',
                        formula: 'quantity',
                        default: false
                    },
                    {
                        name: 'estimated_days',
                        label: '预计工期',
                        type: 'sum',
                        formula: 'duration * quantity',
                        default: false
                    }
                ],
                
                // 默认筛选
                defaultFilters: {
                    stage: 'machine_install',
                    status: 'ongoing'
                },
                
                // 筛选选项
                filterOptions: {
                    stage: [
                        { value: 'design', label: '设计' },
                        { value: 'purchase', label: '采购' },
                        { value: 'material', label: '发料' },
                        { value: 'machine_install', label: '机装' },
                        { value: 'elec_install', label: '电装' },
                        { value: 'debug', label: '调试' }
                    ],
                    status: [
                        { value: 'all', label: '全部' },
                        { value: 'ongoing', label: '进行中' },
                        { value: 'complete', label: '已完成' },
                        { value: 'not_started', label: '未开始' }
                    ]
                },
                
                // 数据钻取路径
                drillDown: {
                    enabled: true,
                    levels: [
                        { field: 'base', label: '基地' },
                        { field: 'machine_type', label: '机型' },
                        { field: 'department', label: '部门', placeholder: true },
                        { field: 'team', label: '组别', placeholder: true },
                        { field: 'projects', label: '项目明细', type: 'detail' }
                    ]
                },
                
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: 'analysis_stage_distribution',
                name: '项目阶段分布',
                description: '统计各阶段项目数量及占比',
                category: 'project',
                
                dimensions: ['stage', 'base'],
                dimensionLabels: {
                    stage: '阶段',
                    base: '基地'
                },
                
                metrics: [
                    {
                        name: 'project_count',
                        label: '项目数',
                        type: 'count',
                        default: true
                    },
                    {
                        name: 'percentage',
                        label: '占比',
                        type: 'percentage',
                        formula: 'count / total * 100',
                        decimals: 1,
                        default: true
                    }
                ],
                
                defaultFilters: {
                    base: 'all'
                },
                
                filterOptions: {
                    base: [
                        { value: 'all', label: '全部基地' },
                        { value: '惠州', label: '惠州' },
                        { value: '溧阳', label: '溧阳' }
                    ]
                },
                
                drillDown: {
                    enabled: true,
                    levels: [
                        { field: 'stage', label: '阶段' },
                        { field: 'base', label: '基地' },
                        { field: 'machine_type', label: '机型' },
                        { field: 'projects', label: '项目明细', type: 'detail' }
                    ]
                },
                
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: 'analysis_delivery_forecast',
                name: '交付预测',
                description: '未来4周交付计划预测',
                category: 'delivery',
                
                dimensions: ['week', 'base', 'machine_type'],
                dimensionLabels: {
                    week: '周次',
                    base: '基地',
                    machine_type: '机型'
                },
                
                metrics: [
                    {
                        name: 'planned_count',
                        label: '计划交付',
                        type: 'count',
                        default: true
                    },
                    {
                        name: 'risk_high',
                        label: '高风险',
                        type: 'count',
                        condition: 'risk === "high"',
                        color: '#ef4444',
                        default: true
                    },
                    {
                        name: 'risk_medium',
                        label: '中风险',
                        type: 'count',
                        condition: 'risk === "medium"',
                        color: '#f59e0b',
                        default: true
                    }
                ],
                
                defaultFilters: {
                    weeks: 4
                },
                
                filterOptions: {
                    weeks: [
                        { value: 2, label: '未来2周' },
                        { value: 4, label: '未来4周' },
                        { value: 8, label: '未来8周' }
                    ]
                },
                
                drillDown: {
                    enabled: true,
                    levels: [
                        { field: 'week', label: '周次' },
                        { field: 'base', label: '基地' },
                        { field: 'projects', label: '项目明细', type: 'detail' }
                    ]
                },
                
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            }
        ];
    }

    /**
     * 获取所有配置
     */
    getAll() {
        if (this._cache) return this._cache;
        
        const data = localStorage.getItem(this.storageKey);
        if (data) {
            this._cache = JSON.parse(data);
        } else {
            this._cache = [...this._defaultConfigs];
            this._persist(this._cache);
        }
        
        return this._cache;
    }

    /**
     * 获取单个配置
     */
    get(id) {
        return this.getAll().find(c => c.id === id);
    }

    /**
     * 按分类获取
     */
    getByCategory(category) {
        return this.getAll().filter(c => c.category === category);
    }

    /**
     * 获取分类列表
     */
    getCategories() {
        const configs = this.getAll();
        const categories = [...new Set(configs.map(c => c.category))];
        return categories.map(cat => ({
            id: cat,
            name: this._getCategoryName(cat),
            count: configs.filter(c => c.category === cat).length
        }));
    }

    _getCategoryName(category) {
        const names = {
            manpower: '人力分析',
            project: '项目分析',
            delivery: '交付预测',
            quality: '质量分析'
        };
        return names[category] || category;
    }

    /**
     * 创建配置
     */
    create(data) {
        const config = {
            id: `analysis_${Date.now()}`,
            ...data,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        const configs = this.getAll();
        configs.push(config);
        this._persist(configs);
        
        return config;
    }

    /**
     * 更新配置
     */
    update(id, updates) {
        const configs = this.getAll();
        const index = configs.findIndex(c => c.id === id);
        
        if (index === -1) return null;
        
        configs[index] = {
            ...configs[index],
            ...updates,
            id,
            updatedAt: new Date().toISOString()
        };
        
        this._persist(configs);
        return configs[index];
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
     * 复制配置
     */
    duplicate(id) {
        const config = this.get(id);
        if (!config) return null;
        
        const copy = {
            ...JSON.parse(JSON.stringify(config)),
            id: `analysis_${Date.now()}`,
            name: `${config.name} (复制)`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        const configs = this.getAll();
        configs.push(copy);
        this._persist(configs);
        
        return copy;
    }

    /**
     * 重置为默认
     */
    resetToDefaults() {
        this._cache = [...this._defaultConfigs];
        this._persist(this._cache);
        return this._cache;
    }

    /**
     * 持久化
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

// 维度选项定义（用于编辑器）
AnalysisConfigManager.DIMENSION_OPTIONS = [
    { value: 'base', label: '基地', icon: '🏭' },
    { value: 'machine_type', label: '机型', icon: '🔧' },
    { value: 'stage', label: '阶段', icon: '📊' },
    { value: 'department', label: '部门', icon: '👥', placeholder: true },
    { value: 'team', label: '组别', icon: '👤', placeholder: true },
    { value: 'week', label: '周次', icon: '📅' }
];

// 指标类型定义
AnalysisConfigManager.METRIC_TYPES = [
    { value: 'count', label: '计数', description: '统计项目数量' },
    { value: 'sum', label: '求和', description: '对字段值求和' },
    { value: 'avg', label: '平均值', description: '计算平均值' },
    { value: 'percentage', label: '百分比', description: '计算占比' }
];

// 图表类型定义
AnalysisConfigManager.CHART_TYPES = [
    { value: 'bar', label: '柱状图', icon: '📊', supports: ['group', 'stack'] },
    { value: 'line', label: '折线图', icon: '📈', supports: ['multi'] },
    { value: 'pie', label: '饼图', icon: '🥧', supports: [] },
    { value: 'mixed', label: '混合图', icon: '📉', supports: ['bar+line'] },
    { value: 'table', label: '数据表', icon: '📋', supports: [] },
    { value: 'pivot', label: '透视表', icon: '🔲', supports: [] }
];

if (typeof module !== 'undefined' && module.exports) {
    module.exports = AnalysisConfigManager;
}
