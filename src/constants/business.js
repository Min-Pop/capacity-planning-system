/**
 * 业务相关常量
 * @module business
 */

/** 生产阶段配置 */
const PRODUCTION_STAGES = [
    { code: 'design', name: '设计', color: '#3b82f6', icon: '📐' },
    { code: 'purchase', name: '采购', color: '#f59e0b', icon: '📦' },
    { code: 'material', name: '发料', color: '#8b5cf6', icon: '📋' },
    { code: 'machine', name: '机装', color: '#10b981', icon: '🔧' },
    { code: 'elec', name: '电装', color: '#06b6d4', icon: '⚡' },
    { code: 'debug', name: '调试', color: '#ec4899', icon: '🔬' },
    { code: 'fat', name: 'FAT', color: '#14b8a6', icon: 'FAT' },
    { code: 'packing', name: '???', color: '#f97316', icon: 'PKG' },
    { code: 'ship', name: '出货', color: '#6366f1', icon: '🚚' },
    { code: 'done', name: '???', color: '#475569', icon: 'DONE' },
];

/** 基地配置 */
const BASES = [
    { code: 'huizhou', name: '惠州', shortName: '惠' },
    { code: 'liyang', name: '溧阳', shortName: '溧' },
    { code: 'ningde', name: '宁德', shortName: '宁' },
];

/** 机型分类 */
const MACHINE_CATEGORIES = [
    { code: 'production', name: '生产设备', icon: '⚙️' },
    { code: 'testing', name: '测试设备', icon: '🔬' },
    { code: 'packaging', name: '包装设备', icon: '📦' },
    { code: 'auxiliary', name: '辅助设备', icon: '🔧' },
];

/** 机台状态 */
const MACHINE_STATUSES = [
    { code: 'active', name: '启用', color: '#10b981' },
    { code: 'inactive', name: '停用', color: '#ef4444' },
    { code: 'maintenance', name: '维护中', color: '#f59e0b' },
];

/** 用户角色 */
const USER_ROLES = [
    { code: 'admin', name: '管理员', permissions: ['read', 'write', 'delete', 'manage'] },
    { code: 'manager', name: '经理', permissions: ['read', 'write', 'manage'] },
    { code: 'engineer', name: '工程师', permissions: ['read', 'write'] },
    { code: 'user', name: '普通用户', permissions: ['read'] },
];

/** 图表类型配置 */
const CHART_TYPES = [
    { id: 'huizhou-mechanical', name: '惠州-机装阶段', icon: '📊', description: '惠州基地机装阶段负荷统计' },
    { id: 'huizhou-electrical', name: '惠州-电装阶段', icon: '⚡', description: '惠州基地电装阶段负荷统计' },
    { id: 'huizhou-debug', name: '惠州-调试阶段', icon: '🔬', description: '惠州基地调试阶段负荷统计' },
    { id: 'liyang-mechanical', name: '溧阳-机装阶段', icon: '📊', description: '溧阳基地机装阶段负荷统计' },
    { id: 'liyang-electrical', name: '溧阳-电装阶段', icon: '⚡', description: '溧阳基地电装阶段负荷统计' },
    { id: 'liyang-debug', name: '溧阳-调试阶段', icon: '🔬', description: '溧阳基地调试阶段负荷统计' },
    { id: 'design', name: '设计中', icon: '📐', description: '设计阶段项目统计' },
    { id: 'purchase', name: '采购中', icon: '📦', description: '采购阶段项目统计' },
    { id: 'ship', name: '出货', icon: '🚚', description: '出货阶段项目统计' },
];

/** 导出模板 */
const EXPORT_TEMPLATES = [
    { id: 'capacityTrend', name: '产能趋势报告', description: '包含各阶段机台数趋势、人力需求分析的完整报告' },
    { id: 'weeklyReport', name: '周报数据', description: '项目关键节点变化追踪周报' },
    { id: 'manpowerAnalysis', name: '人力分析报告', description: '各部门人力需求与缺口分析' },
    { id: 'departmentStats', name: '部门统计报告', description: '生产部、研发部、采购物料部统计数据' },
];

module.exports = {
    PRODUCTION_STAGES,
    BASES,
    MACHINE_CATEGORIES,
    MACHINE_STATUSES,
    USER_ROLES,
    CHART_TYPES,
    EXPORT_TEMPLATES,
};
