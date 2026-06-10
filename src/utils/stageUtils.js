/**
 * 统一阶段计算工具
 * 前后端共用同一套阶段推断逻辑 —— 模糊的正确
 *
 * 7个阶段：设计 → 采购 → 机装 → 电装 → 调试 → FAT → 待出货
 */

/**
 * 计算项目当前阶段
 * @param {Object} project - 项目对象
 * @param {Date} [referenceDate] - 参考日期，默认今天
 * @returns {string} 阶段标识
 */
function calculateStage(project, referenceDate = new Date()) {
    if (project.lifecycle_status === 'shipped') return 'done';

    const today = new Date(referenceDate);
    today.setHours(23, 59, 59, 999);
    const reached = (...values) => values.some(value => {
        if (!value) return false;
        const date = new Date(value);
        return !Number.isNaN(date.getTime()) && date <= today;
    });

    // 计划发货日期只用于逾期判断，不能证明已经实际出货。
    // 待出货只统计已明确满足发货条件的项目；FAT/打包完成但未满足发货条件时归为打包中。
    if (reached(project.ship_ready_date)) return 'ship';
    if (reached(project.pack_end, project.fat_end)) return 'packing';
    if (reached(project.fat_start, project.debug_end)) return 'fat';
    if (reached(project.debug_start, project.elec_install_end)) return 'debug';
    if (reached(project.elec_install_start, project.machine_install_end)) return 'elec';
    if (reached(project.machine_install_start)) return 'machine';
    if (reached(project.design_end, project.purchase_end, project.material_issue_start, project.material_issue_end)) {
        return 'purchase';
    }

    if (project.design_end) {
        const bomDate = new Date(project.design_end);
        if (!Number.isNaN(bomDate.getTime()) && bomDate > today) {
            const daysUntilBom = Math.ceil((bomDate - today) / 86400000);
            return daysUntilBom <= 30 ? 'design' : 'pending_design';
        }
    }

    return 'pending_design';
}

/**
 * 阶段中文标签映射
 */
const STAGE_LABELS = {
    pending_design: '待设计',
    design: '设计中',
    purchase: '采购中',
    machine: '机装中',
    elec: '电装中',
    debug: '调试中',
    fat: 'FAT中',
    packing: '打包中',
    ship: '待出货',
    done: '已出货'
};

/**
 * 阶段颜色映射
 */
const STAGE_COLORS = {
    pending_design: '#64748b',
    design: '#7c3aed',
    purchase: '#f59e0b',
    machine: '#00d4ff',
    elec: '#8b5cf6',
    debug: '#00ff88',
    fat: '#ff3366',
    packing: '#f97316',
    ship: '#64748b',
    done: '#475569'
};

/**
 * 获取阶段标签
 */
function getStageLabel(stage) {
    return STAGE_LABELS[stage] || stage;
}

/**
 * 获取阶段颜色
 */
function getStageColor(stage) {
    return STAGE_COLORS[stage] || '#64748b';
}

module.exports = {
    calculateStage,
    getStageLabel,
    getStageColor,
    STAGE_LABELS,
    STAGE_COLORS
};
