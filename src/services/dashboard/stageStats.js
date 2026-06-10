/**
 * 阶段统计服务
 * 支持自然月和半月统计模式
 */

const db = require('../../models/database');
const { calculateStage } = require('../../utils/stageUtils');
const { normalizeDate } = require('../../utils/dateUtils');
const { matchBaseFilter } = require('../../utils/baseUtils');

/**
 * 获取阶段统计
 * @param {Object} params - 查询参数
 * @param {string} params.base - 基地
 * @param {string} params.startDate - 开始日期
 * @param {string} params.endDate - 结束日期
 * @param {string} params.periodType - 周期类型 ('month'|'half-month'|'week')
 * @returns {Array} 统计结果
 */
function getStageStats(params = {}) {
    const { base = 'all', startDate, endDate, periodType = 'month' } = params;

    if (!startDate || !endDate) {
        throw new Error('开始日期和结束日期不能为空');
    }

    const projects = db.getProjectsForDashboard?.('latest') || db.getAllProjects();

    // 生成时间段
    let periods = [];
    if (periodType === 'half-month') {
        periods = generateHalfMonths(startDate, endDate);
    } else if (periodType === 'week') {
        periods = generateWeeks(startDate, endDate);
    } else {
        periods = generateMonths(startDate, endDate);
    }

    // 计算每个周期的统计
    return periods.map(period => {
        const stats = calculatePeriodStats(projects, period, base);
        return {
            period: period.key,
            label: period.label,
            startDate: period.start,
            endDate: period.end,
            base,
            stats
        };
    });
}

/**
 * 生成半月时间段
 */
function generateHalfMonths(startDate, endDate) {
    const periods = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    let current = new Date(start);

    while (current <= end) {
        const year = current.getFullYear();
        const month = current.getMonth() + 1;

        // 上半月: 1-15日
        const half1Start = new Date(year, current.getMonth(), 1);
        const half1End = new Date(year, current.getMonth(), 15);

        if (half1Start <= end && half1End >= start) {
            periods.push({
                key: `${year}-${month.toString().padStart(2, '0')}-H1`,
                label: `${month}月上`,
                start: half1Start.toISOString().split('T')[0],
                end: half1End.toISOString().split('T')[0]
            });
        }

        // 下半月: 16日-月底
        const lastDay = new Date(year, current.getMonth() + 1, 0).getDate();
        const half2Start = new Date(year, current.getMonth(), 16);
        const half2End = new Date(year, current.getMonth(), lastDay);

        if (half2Start <= end && half2End >= start) {
            periods.push({
                key: `${year}-${month.toString().padStart(2, '0')}-H2`,
                label: `${month}月下`,
                start: half2Start.toISOString().split('T')[0],
                end: half2End.toISOString().split('T')[0]
            });
        }

        // 下一个月
        current.setMonth(current.getMonth() + 1);
    }

    return periods;
}

/**
 * 生成自然月时间段
 */
function generateMonths(startDate, endDate) {
    const periods = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    let current = new Date(start.getFullYear(), start.getMonth(), 1);

    while (current <= end) {
        const year = current.getFullYear();
        const month = current.getMonth() + 1;
        const lastDay = new Date(year, current.getMonth() + 1, 0).getDate();

        const monthStart = new Date(year, current.getMonth(), 1);
        const monthEnd = new Date(year, current.getMonth(), lastDay);

        // 确保在查询范围内
        const actualStart = monthStart < start ? start : monthStart;
        const actualEnd = monthEnd > end ? end : monthEnd;

        periods.push({
            key: `${year}-${month.toString().padStart(2, '0')}`,
            label: `${month}月`,
            start: actualStart.toISOString().split('T')[0],
            end: actualEnd.toISOString().split('T')[0]
        });

        current.setMonth(current.getMonth() + 1);
    }

    return periods;
}

/**
 * 生成周时间段
 */
function generateWeeks(startDate, endDate) {
    const periods = [];
    const start = new Date(startDate);
    const end = new Date(endDate);

    // 调整到周一开始
    let current = new Date(start);
    const dayOfWeek = current.getDay() || 7;
    current.setDate(current.getDate() - dayOfWeek + 1);

    while (current <= end) {
        const weekStart = new Date(current);
        const weekEnd = new Date(current);
        weekEnd.setDate(weekEnd.getDate() + 6);

        // 确保在查询范围内
        const actualStart = weekStart < start ? start : weekStart;
        const actualEnd = weekEnd > end ? end : weekEnd;

        const year = weekStart.getFullYear();
        const weekNum = getWeekNumber(weekStart);

        periods.push({
            key: `${year}-W${weekNum.toString().padStart(2, '0')}`,
            label: `W${weekNum}`,
            start: actualStart.toISOString().split('T')[0],
            end: actualEnd.toISOString().split('T')[0]
        });

        current.setDate(current.getDate() + 7);
    }

    return periods;
}

/**
 * 计算单个周期的统计
 */
function calculatePeriodStats(projects, period, base) {
    const periodStart = new Date(period.start);
    const periodEnd = new Date(period.end);

    // 过滤基地
    let filtered = projects.filter(p => {
        if (base !== 'all' && !matchBaseFilter(p.base, base)) return false;
        return true;
    });

    // 初始化统计（统一7个阶段）
    const stats = {
        pending_design: 0,
        design: 0,
        purchase: 0,
        machine: 0,
        elec: 0,
        debug: 0,
        fat: 0,
        packing: 0,
        ship: 0,
        done: 0,
        total: 0
    };

    filtered.forEach(project => {
        const stage = calculateStage(project, periodEnd);
        if (!stage) return;

        stats.total++;
        if (stats[stage] !== undefined) {
            stats[stage]++;
        }
    });

    return stats;
}

/**
 * 获取周数
 */
function getWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

module.exports = {
    getStageStats,
    generateHalfMonths,
    generateMonths
};
