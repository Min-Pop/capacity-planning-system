/**
 * 负荷统计模块
 * @module stats/load
 */

const db = require('../../models/database');
const { calculateStage } = require('../../utils/stageUtils');
const { matchBaseFilter } = require('../../utils/baseUtils');

/**
 * 获取各阶段负荷统计
 * @param {Object} params - 查询参数
 * @returns {Object}
 */
function getLoadStats(params) {
    const { base = 'all', date } = params;
    const queryDate = date ? new Date(date) : new Date();

    const projects = db.getProjectsForDashboard?.('latest') || db.getAllProjects();

    // 过滤基地
    let filtered = projects;
    if (base !== 'all') {
        filtered = projects.filter(p => matchBaseFilter(p.base, base));
    }

    // 计算各阶段项目数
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
        done: 0
    };

    filtered.forEach(project => {
        const stage = calculateStage(project, queryDate);
        if (stage && stats[stage] !== undefined) {
            stats[stage]++;
        }
    });

    return {
        date: queryDate.toISOString().split('T')[0],
        base,
        stats
    };
}

module.exports = {
    getLoadStats,
};
