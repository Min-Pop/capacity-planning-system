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
    const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const isDone = (dateStr) => {
        if (!dateStr) return false;
        const d = parseLocalDate(dateStr);
        return d && d <= todayDate;
    };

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
    // B) 设计未完成，但BOM计划已排（30天内即将完成）→ 模糊正确
    if (project.design_end) {
        const d = parseLocalDate(project.design_end);
        if (d && d > todayDate) {
            const days = Math.floor((d - todayDate) / 86400000);
            if (days <= 30) return 'purchase';
        }
    }

    // 阶段1: 设计中
    return 'design';
}

/**
 * 阶段配置（用于图表和UI）
 */
export const STAGE_CONFIG = [
    { key: 'design', label: '设计中', color: '#7c3aed' },
    { key: 'purchase', label: '采购中', color: '#f59e0b' },
    { key: 'machine', label: '机装中', color: '#00d4ff' },
    { key: 'elec', label: '电装中', color: '#8b5cf6' },
    { key: 'debug', label: '调试中', color: '#00ff88' },
    { key: 'fat', label: 'FAT中', color: '#ff3366' },
    { key: 'ship', label: '待出货', color: '#64748b' }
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
