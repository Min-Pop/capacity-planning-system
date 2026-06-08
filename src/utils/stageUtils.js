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
    const today = new Date(referenceDate);
    const isDone = (dateStr) => dateStr && new Date(dateStr) <= today;

    // 阶段7: 待出货 — FAT已完成
    if (isDone(project.fat_end)) return 'ship';

    // 阶段6: FAT中 — 调试完成且FAT未完成
    if (isDone(project.debug_end)) return 'fat';

    // 阶段5: 调试中 — 电装完成且调试未完成
    if (isDone(project.elec_install_end)) return 'debug';

    // 阶段4: 电装中 — 机装完成且电装未完成
    if (isDone(project.machine_install_end)) return 'elec';

    // 阶段3: 机装中 — 采购已完成且机装已开始
    if (isDone(project.purchase_end)) {
        if (isDone(project.machine_install_start)) return 'machine';
        return 'purchase'; // 采购完成但机装还没开始 → 模糊正确
    }

    // 阶段2: 采购中
    // A) 设计已完成（BOM已完成）
    if (isDone(project.design_end)) return 'purchase';
    // B) 设计未完成，但BOM计划已排（30天内即将完成）→ 模糊正确，算采购中
    if (project.design_end) {
        const d = new Date(project.design_end);
        if (d > today) {
            const days = Math.floor((d - today) / 86400000);
            if (days <= 30) return 'purchase';
        }
    }

    // 阶段1: 设计中（BOM还早 或 没有BOM计划）
    return 'design';
}

/**
 * 阶段中文标签映射
 */
const STAGE_LABELS = {
    design: '设计中',
    purchase: '采购中',
    machine: '机装中',
    elec: '电装中',
    debug: '调试中',
    fat: 'FAT中',
    ship: '待出货'
};

/**
 * 阶段颜色映射
 */
const STAGE_COLORS = {
    design: '#7c3aed',
    purchase: '#f59e0b',
    machine: '#00d4ff',
    elec: '#8b5cf6',
    debug: '#00ff88',
    fat: '#ff3366',
    ship: '#64748b'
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
