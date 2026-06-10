/**
 * 统计计算核心模块
 * @module stats/calculator
 */

const db = require('../../models/database');
const { getWeeksInRange, getMonthsInRange, parseWeek, getMonthRange } = require('../../utils/dateUtils');
const { calculateStage } = require('../../utils/stageUtils');
const { matchBaseFilter } = require('../../utils/baseUtils');
const { generateQuarters } = require('./helpers');

/**
 * 统计指定时间段内的项目数据
 * @param {Object} params - 统计参数
 * @returns {Array} 统计结果数组
 */
function calculateStats(params) {
    const { base = 'all', startDate, endDate, periodType = 'month' } = params;

    if (!startDate || !endDate) {
        throw new Error('开始日期和结束日期不能为空');
    }

    const projects = db.getProjectsForDashboard?.('latest') || db.getAllProjects();

    // 生成时间段
    let periods = [];
    if (periodType === 'week') {
        periods = getWeeksInRange(startDate, endDate).map(week => ({
            key: week,
            label: week,
            ...parseWeek(week),
        }));
    } else if (periodType === 'month') {
        periods = getMonthsInRange(startDate, endDate).map(month => ({
            key: month,
            label: month,
            ...getMonthRange(month),
        }));
    } else {
        // 季度
        periods = generateQuarters(startDate, endDate);
    }

    // 过滤基地（移出周期循环，避免重复过滤）
    let filtered = projects;
    if (base !== 'all') {
        filtered = projects.filter(p => matchBaseFilter(p.base, base));
    }

    const results = periods.map(period => {
        const periodEnd = new Date(period.end);

        // 初始化各阶段统计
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

        return {
            period: period.key,
            periodLabel: period.label,
            startDate: period.start,
            endDate: period.end,
            base: base,
            stats,
        };
    });

    return results;
}

module.exports = {
    calculateStats,
};
