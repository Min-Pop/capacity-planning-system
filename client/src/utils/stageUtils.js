/**
 * 统一阶段计算工具（前端）
 * 与后端 src/utils/stageUtils.js 保持逻辑一致
 *
 * 7个阶段：设计 → 采购 → 机装 → 电装 → 调试 → FAT → 待出货
 */

/**
 * 将日期字符串解析为本地日期（去掉时间部分）
 */
export function parseLocalDate(dateStr) {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * 计算项目当前阶段
 * @param {Object} project - 项目对象
 * @param {Date} [today] - 参考日期，默认今天
 * @returns {string} 阶段标识
 */
export function calculateStage(project, today = new Date()) {
    if (project.lifecycle_status === 'shipped') return 'done';

    const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    todayDate.setHours(23, 59, 59, 999);
    const reached = (...values) => values.some(value => {
        const date = parseLocalDate(value);
        return date && date <= todayDate;
    });

    if (reached(project.ship_ready_date, project.pack_end, project.fat_end)) return 'ship';
    if (reached(project.fat_start, project.debug_end)) return 'fat';
    if (reached(project.debug_start, project.elec_install_end)) return 'debug';
    if (reached(project.elec_install_start, project.machine_install_end)) return 'elec';
    if (reached(project.machine_install_start)) return 'machine';
    if (reached(project.design_end, project.purchase_end, project.material_issue_start, project.material_issue_end)) {
        return 'purchase';
    }

    const bomDate = parseLocalDate(project.design_end);
    if (bomDate && bomDate > todayDate) {
        const daysUntilBom = Math.ceil((bomDate - todayDate) / 86400000);
        return daysUntilBom <= 30 ? 'design' : 'pending_design';
    }

    return 'pending_design';
}

/**
 * 阶段配置（用于图表和UI）
 */
export const STAGE_CONFIG = [
    { key: 'pending_design', label: '待设计', color: '#64748b' },
    { key: 'design', label: '设计中', color: '#7c3aed' },
    { key: 'purchase', label: '采购中', color: '#f59e0b' },
    { key: 'machine', label: '机装中', color: '#00d4ff' },
    { key: 'elec', label: '电装中', color: '#8b5cf6' },
    { key: 'debug', label: '调试中', color: '#00ff88' },
    { key: 'fat', label: 'FAT中', color: '#ff3366' },
    { key: 'ship', label: '待出货', color: '#64748b' },
    { key: 'done', label: '已出货', color: '#475569' }
];

/**
 * 阶段标签映射
 */
export const STAGE_LABELS = Object.fromEntries(
    STAGE_CONFIG.map(s => [s.key, s.label])
);

/**
 * 阶段颜色映射
 */
export const STAGE_COLORS = Object.fromEntries(
    STAGE_CONFIG.map(s => [s.key, s.color])
);

/**
 * 获取阶段标签
 */
export function getStageLabel(stage) {
    return STAGE_LABELS[stage] || stage;
}

/**
 * 获取阶段颜色
 */
export function getStageColor(stage) {
    return STAGE_COLORS[stage] || '#64748b';
}
