/**
 * 项目分组统计模块
 * @module stats/projects
 */

const db = require('../../models/database');
const { calculateStage } = require('../../utils/stageUtils');
const { matchBaseFilter } = require('../../utils/baseUtils');

/**
 * 按阶段统计项目列表
 * @param {Object} params - 查询参数
 * @returns {Object}
 */
function getProjectsByStage(params) {
    const { base = 'all', stage, date } = params;
    const queryDate = date ? new Date(date) : new Date();

    let projects = db.getProjectsForDashboard?.('latest') || db.getAllProjects();

    // 过滤基地
    if (base !== 'all') {
        projects = projects.filter(p => matchBaseFilter(p.base, base));
    }

    // 按阶段分组（7个统一阶段）
    const grouped = {
        pending_design: [],
        design: [],
        purchase: [],
        machine: [],
        elec: [],
        debug: [],
        fat: [],
        packing: [],
        ship: [],
        done: []
    };

    projects.forEach(project => {
        const projectStage = calculateStage(project, queryDate);
        if (projectStage && grouped[projectStage]) {
            grouped[projectStage].push(project);
        }
    });

    if (stage) {
        return {
            stage,
            count: grouped[stage]?.length || 0,
            projects: grouped[stage] || [],
        };
    }

    // 统计各阶段数量
    const summary = {};
    for (const [key, list] of Object.entries(grouped)) {
        summary[key] = list.length;
    }

    return {
        date: queryDate.toISOString().split('T')[0],
        base,
        summary,
        grouped,
    };
}

module.exports = {
    getProjectsByStage,
};
