/**
 * 人力需求预测服务
 * 基于计划日期预测未来人力需求
 */

const db = require('../../models/database');
const { calculateStage } = require('../stats/stage');
const configService = require('../stageManpower/config');
const { parseWeek, getWeekRange } = require('../../utils/dateUtils');

/**
 * 预测人力需求
 * @param {Object} params - 预测参数
 * @param {string} params.base - 基地
 * @param {number} params.forecastWeeks - 预测周数
 * @param {Date} params.referenceDate - 参考日期
 * @returns {Object} 预测结果
 */
function forecastManpowerDemand(params = {}) {
    const { base = 'all', forecastWeeks = 4, referenceDate = new Date() } = params;

    const projects = (db.getProjectsForDashboard?.('latest') || db.getAllProjects())
        .filter(project => project.lifecycle_status !== 'shipped');
    const config = configService.getFullConfig();

    // 过滤基地
    const filteredProjects = projects.filter(p => {
        if (base !== 'all' && p.base !== base) return false;
        return true;
    });

    // 获取当前人力配置
    const currentDemand = calculateCurrentDemand(filteredProjects, config, referenceDate);

    // 预测未来N周
    const forecasts = [];
    for (let i = 1; i <= forecastWeeks; i++) {
        const futureDate = new Date(referenceDate);
        futureDate.setDate(futureDate.getDate() + (i * 7));

        const weekNumber = getWeekString(futureDate);
        const demand = calculateDemandAtDate(filteredProjects, config, futureDate);

        forecasts.push({
            week: weekNumber,
            date: futureDate.toISOString().split('T')[0],
            ...demand
        });
    }

    return {
        referenceDate: referenceDate.toISOString(),
        base,
        forecastWeeks,
        current: currentDemand,
        forecasts
    };
}

/**
 * 计算当前人力需求
 */
function calculateCurrentDemand(projects, config, referenceDate) {
    const stageCounts = {
        design: 0,
        machine: 0,
        elec: 0,
        debug: 0
    };

    // 统计各阶段项目数
    projects.forEach(project => {
        const phase = getProjectPhase(project, referenceDate);
        if (phase && stageCounts[phase] !== undefined) {
            stageCounts[phase]++;
        }
    });

    // 计算各阶段人力需求
    const demands = [];
    let totalDemand = 0;

    // 设计阶段
    const designStage = config.stages.find(s => s.code === 'design');
    if (designStage && stageCounts.design > 0) {
        designStage.manpowerTypes?.forEach(mt => {
            const demand = stageCounts.design * mt.coefficient;
            demands.push({
                stage: '设计',
                stageCode: 'design',
                type: mt.name,
                typeCode: mt.code,
                count: stageCounts.design,
                coefficient: mt.coefficient,
                demand: Math.round(demand * 10) / 10
            });
            totalDemand += demand;
        });
    }

    // 机装阶段
    const machineStage = config.stages.find(s => s.code === 'machine_install');
    if (machineStage && stageCounts.machine > 0) {
        machineStage.manpowerTypes?.forEach(mt => {
            const demand = stageCounts.machine * mt.coefficient;
            demands.push({
                stage: '机装',
                stageCode: 'machine',
                type: mt.name,
                typeCode: mt.code,
                count: stageCounts.machine,
                coefficient: mt.coefficient,
                demand: Math.round(demand * 10) / 10
            });
            totalDemand += demand;
        });
    }

    // 电装阶段
    const elecStage = config.stages.find(s => s.code === 'elec_install');
    if (elecStage && stageCounts.elec > 0) {
        elecStage.manpowerTypes?.forEach(mt => {
            const demand = stageCounts.elec * mt.coefficient;
            demands.push({
                stage: '电装',
                stageCode: 'elec',
                type: mt.name,
                typeCode: mt.code,
                count: stageCounts.elec,
                coefficient: mt.coefficient,
                demand: Math.round(demand * 10) / 10
            });
            totalDemand += demand;
        });
    }

    // 调试阶段
    const debugStage = config.stages.find(s => s.code === 'debug');
    if (debugStage && stageCounts.debug > 0) {
        debugStage.manpowerTypes?.forEach(mt => {
            const demand = stageCounts.debug * mt.coefficient;
            demands.push({
                stage: '调试',
                stageCode: 'debug',
                type: mt.name,
                typeCode: mt.code,
                count: stageCounts.debug,
                coefficient: mt.coefficient,
                demand: Math.round(demand * 10) / 10
            });
            totalDemand += demand;
        });
    }

    return {
        totalDemand: Math.round(totalDemand * 10) / 10,
        byStage: stageCounts,
        details: demands
    };
}

/**
 * 计算指定日期的人力需求
 * 基于项目的计划日期进行预测
 */
function calculateDemandAtDate(projects, config, targetDate) {
    const stageCounts = {
        design: 0,
        machine: 0,
        elec: 0,
        debug: 0
    };

    projects.forEach(project => {
        const phase = predictPhaseAtDate(project, targetDate);
        if (phase && stageCounts[phase] !== undefined) {
            stageCounts[phase]++;
        }
    });

    // 计算总需求
    let totalDemand = 0;

    const stageConfigs = [
        { code: 'design', stageCode: 'design', name: '设计' },
        { code: 'machine_install', stageCode: 'machine', name: '机装' },
        { code: 'elec_install', stageCode: 'elec', name: '电装' },
        { code: 'debug', stageCode: 'debug', name: '调试' }
    ];

    const byStage = {};

    stageConfigs.forEach(({ code, stageCode, name }) => {
        const stage = config.stages.find(s => s.code === code);
        const count = stageCounts[stageCode];
        let stageDemand = 0;

        if (stage && count > 0) {
            stage.manpowerTypes?.forEach(mt => {
                stageDemand += count * mt.coefficient;
            });
        }

        byStage[stageCode] = {
            name,
            count,
            demand: Math.round(stageDemand * 10) / 10
        };

        totalDemand += stageDemand;
    });

    return {
        totalDemand: Math.round(totalDemand * 10) / 10,
        byStage
    };
}

/**
 * 获取项目当前阶段
 */
function getProjectPhase(project, date) {
    return calculateStage(project, date);
}

/**
 * 预测项目在未来某日期所处的阶段
 * 基于项目的计划日期进行推断
 */
function predictPhaseAtDate(project, targetDate) {
    const machineStart = project.machine_install_start ? new Date(project.machine_install_start) : null;
    const machineEnd = project.machine_install_end ? new Date(project.machine_install_end) : null;
    const elecStart = project.elec_install_start ? new Date(project.elec_install_start) : null;
    const elecEnd = project.elec_install_end ? new Date(project.elec_install_end) : null;
    const debugStart = project.debug_start ? new Date(project.debug_start) : null;
    const debugEnd = project.debug_end ? new Date(project.debug_end) : null;
    const shipDate = project.ship_plan_date ? new Date(project.ship_plan_date) : null;

    // 已出货
    if (shipDate && shipDate <= targetDate) {
        return null;
    }

    // 调试阶段
    if (debugStart && debugStart <= targetDate) {
        if (!debugEnd || debugEnd > targetDate) {
            return 'debug';
        }
    }

    // 电装阶段
    if (elecStart && elecStart <= targetDate) {
        if (!elecEnd || elecEnd > targetDate) {
            return 'elec';
        }
    }

    // 机装阶段
    if (machineStart && machineStart <= targetDate) {
        if (!machineEnd || machineEnd > targetDate) {
            return 'machine';
        }
    }

    // 设计阶段
    return 'design';
}

/**
 * 获取周次字符串
 */
function getWeekString(date) {
    const year = date.getFullYear();
    const week = getWeekNumber(date);
    return `${year}-W${week.toString().padStart(2, '0')}`;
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
    forecastManpowerDemand,
    calculateCurrentDemand
};
