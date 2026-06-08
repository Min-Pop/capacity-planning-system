/**
 * 看板总览数据服务
 * 聚合各类统计数据提供统一接口
 */

const db = require('../../models/database');
const { calculateStats } = require('../stats/calculator');
const { getProjectsByStage } = require('../stats/projects');
const { getManpowerLoadAnalysis } = require('../manpower/analysis');
const { getLoadStats } = require('../stats/load');
const { detectDelayRisks } = require('./delayRisk');
const { parseWeek, getMonthRange } = require('../../utils/dateUtils');
const { matchBaseFilter } = require('../../utils/baseUtils');

// 看板总览数据简单缓存（5秒TTL），减少高频重复计算
const overviewCache = new Map();
const OVERVIEW_CACHE_TTL_MS = 5000;

function getOverviewCacheKey(params) {
    return `${params.base || 'all'}|${params.timeRange || '1m'}|${params.periodType || 'month'}`;
}

/**
 * 获取看板总览数据
 * @param {Object} params - 查询参数
 * @param {string} params.base - 基地 ('huizhou'|'liyang'|'all')
 * @param {string} params.timeRange - 时间范围 ('1w'|'1m'|'3m'|'6m'|'12m')
 * @param {string} params.periodType - 周期类型 ('week'|'month'|'half-month')
 * @returns {Object} 总览数据
 */
function getOverview(params = {}) {
    const { base = 'all', timeRange = '1m', periodType = 'month' } = params;

    const cacheKey = getOverviewCacheKey(params);
    const cached = overviewCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < OVERVIEW_CACHE_TTL_MS) {
        return { ...cached.data, timestamp: new Date().toISOString() };
    }

    // 计算时间范围
    const { startDate, endDate } = calculateTimeRange(timeRange);

    // 获取当前统计
    const today = new Date();
    const stageSummary = getProjectsByStage({ base, date: today.toISOString() });

    // 计算趋势数据
    const trends = calculateStats({
        base,
        startDate,
        endDate,
        periodType
    });

    // 获取人力分析
    const month = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const manpowerAnalysis = getManpowerLoadAnalysis({ base, month, granularity: 'month' });

    // 获取负荷统计
    const loadStats = getLoadStats({ base, date: today.toISOString() });

    // 获取延期风险
    const delayRisks = detectDelayRisks({ base });

    // 获取所有项目并复用，避免多次全量扫描
    const projects = db.getProjectsForDashboard?.('latest') || db.getAllProjects();

    // 计算本周新增
    const weekInfo = parseWeek(getCurrentWeek());
    const newThisWeek = calculateNewThisWeek(projects, base, weekInfo);

    // 计算即将出货
    const upcomingShipments = calculateUpcomingShipments(projects, base, 7);

    const result = {
        timestamp: new Date().toISOString(),
        base,
        timeRange,
        periodType,
        summary: {
            totalProjects: stageSummary.summary ? Object.values(stageSummary.summary).reduce((a, b) => a + b, 0) : 0,
            byStage: stageSummary.summary || {},
            newThisWeek: newThisWeek.count,
            delayedProjects: delayRisks.totalProjectsAtRisk,
            upcomingShipments: upcomingShipments.length
        },
        manpower: {
            current: manpowerAnalysis.current,
            gaps: manpowerAnalysis.gaps
        },
        load: loadStats.stats,
        trends: trends.slice(-6), // 最近6个周期
        risks: {
            total: delayRisks.totalRisks,
            projectsAtRisk: delayRisks.totalProjectsAtRisk,
            byType: delayRisks.byType,
            highPriority: delayRisks.highPriority?.slice(0, 5) || [] // 前5个高风险
        },
        upcoming: upcomingShipments.slice(0, 10) // 前10个即将出货
    };

    overviewCache.set(cacheKey, { data: result, timestamp: Date.now() });
    return result;
}

/**
 * 计算时间范围
 */
function calculateTimeRange(timeRange) {
    const endDate = new Date();
    const startDate = new Date();

    switch (timeRange) {
        case '1w':
            startDate.setDate(startDate.getDate() - 7);
            break;
        case '1m':
            startDate.setMonth(startDate.getMonth() - 1);
            break;
        case '3m':
            startDate.setMonth(startDate.getMonth() - 3);
            break;
        case '6m':
            startDate.setMonth(startDate.getMonth() - 6);
            break;
        case '12m':
            startDate.setFullYear(startDate.getFullYear() - 1);
            break;
        default:
            startDate.setMonth(startDate.getMonth() - 1);
    }

    return {
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0]
    };
}

/**
 * 获取当前周次
 */
function getCurrentWeek() {
    const now = new Date();
    const year = now.getFullYear();
    const week = getWeekNumber(now);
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

/**
 * 计算本周新增项目
 */
function calculateNewThisWeek(projects, base, weekInfo) {
    const filtered = projects.filter(p => {
        if (base !== 'all' && !matchBaseFilter(p.base, base)) return false;
        const startDate = p.machine_install_start;
        if (!startDate) return false;
        const date = new Date(startDate);
        return date >= new Date(weekInfo.start) && date <= new Date(weekInfo.end);
    });

    return {
        count: filtered.length,
        projects: filtered.slice(0, 10).map(p => ({
            id: p.id,
            contract_no: p.contract_no,
            customer: p.customer,
            process_name: p.process_name,
            machine_install_start: p.machine_install_start
        }))
    };
}

/**
 * 计算即将出货项目
 */
function calculateUpcomingShipments(projects, base, days) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const future = new Date();
    future.setDate(today.getDate() + days);
    future.setHours(23, 59, 59, 999);

    return projects
        .filter(p => {
            if (base !== 'all' && !matchBaseFilter(p.base, base)) return false;
            if (!p.ship_plan_date) return false;
            const shipDate = new Date(p.ship_plan_date);
            return shipDate >= today && shipDate <= future && p.lifecycle_status !== 'shipped';
        })
        .sort((a, b) => new Date(a.ship_plan_date) - new Date(b.ship_plan_date))
        .map(p => ({
            id: p.id,
            contract_no: p.contract_no,
            customer: p.customer,
            process_name: p.process_name,
            ship_plan_date: p.ship_plan_date,
            daysLeft: Math.ceil((new Date(p.ship_plan_date) - today) / 86400000)
        }));
}

/**
 * 计算人力汇总
 */
function calculateManpowerSummary(manpowerAnalysis) {
    if (manpowerAnalysis.current) return manpowerAnalysis.current;
    if (!manpowerAnalysis.manpower) return { demand: 0, config: 0 };

    const totalDemand = manpowerAnalysis.manpower.reduce((sum, m) => sum + (m.demand || 0), 0);

    // 从人力配置数据库读取当前配置
    const db = require('../../models/database');
    const configs = db.getAllManpowerConfig();
    const totalConfig = configs.reduce((sum, cfg) => {
        if (cfg.personnel) {
            return sum + Object.values(cfg.personnel).reduce((s, v) => s + (v || 0), 0);
        }
        return sum;
    }, 0);

    return {
        demand: Math.round(totalDemand * 10) / 10,
        config: totalConfig
    };
}

/**
 * 计算人力缺口
 */
function calculateManpowerGaps(manpowerAnalysis) {
    if (manpowerAnalysis.gaps) return manpowerAnalysis.gaps;
    if (!manpowerAnalysis.manpower) return [];

    return manpowerAnalysis.manpower
        .filter(m => m.demand > 0)
        .map(m => ({
            stage: m.stageName,
            type: m.manpowerType,
            demand: m.demand,
            gap: -m.demand // 简化计算，实际需要对比配置
        }));
}

module.exports = {
    getOverview,
    calculateManpowerSummary,
    calculateManpowerGaps
};
