/**
 * 负荷分析模块 - 按人天计算，支持天/周/月维度
 * @module manpower/analysis
 */

const db = require('../../models/database');
const { getManpowerConfig, getManpowerConfigAggregate } = require('./config');
const { matchBaseFilter, getBaseSubBases } = require('../../utils/baseUtils');

// 简单内存缓存（5秒TTL）
const loadAnalysisCache = new Map();
const LOAD_ANALYSIS_CACHE_TTL_MS = 5000;

function getLoadAnalysisCacheKey(params) {
    return `${params.base || 'all'}|${params.month || ''}|${params.granularity || 'month'}`;
}

/**
 * 判断某天是否在日期区间内（只比较日期部分）
 */
function containsDate(startStr, endStr, targetDate) {
    if (!startStr || !endStr || !targetDate) return false;
    const start = new Date(startStr);
    const end = new Date(endStr);
    const t = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
    const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    return t >= s && t <= e;
}

/**
 * 获取日期所在周的周一
 */
function getWeekMonday(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
}

/**
 * 获取月份的天数
 */
function getDaysInMonth(monthStr) {
    const [y, m] = monthStr.split('-').map(Number);
    return new Date(y, m, 0).getDate();
}

/**
 * 计算单天的各阶段人力需求
 */
function calcDailyDemand(projects, machineTypeMap, currentDate) {
    const demand = { design: 0, purchase: 0, machine: 0, elec: 0, debug: 0 };

    projects.forEach(project => {
        const mt = machineTypeMap.get(project.machine_type);
        const coef = mt?.coefficients || {};
        const qty = project.quantity || 1;

        // 设计阶段
        if (containsDate(project.design_start || project.po_date, project.design_end, currentDate)) {
            demand.design += (coef.design || 1) * qty;
        }
        // 采购阶段（design_end ~ purchase_end）
        if (containsDate(project.design_end, project.purchase_end, currentDate)) {
            demand.purchase += (coef.purchase || 0.5) * qty;
        }
        // 机装阶段
        if (containsDate(project.machine_install_start, project.machine_install_end, currentDate)) {
            demand.machine += (coef.machine_install || 1) * qty;
        }
        // 电装阶段
        if (containsDate(project.elec_install_start, project.elec_install_end, currentDate)) {
            demand.elec += (coef.elec_install || 1) * qty;
        }
        // 调试阶段
        if (containsDate(project.debug_start, project.debug_end, currentDate)) {
            demand.debug += (coef.debug || 1) * qty;
        }
    });

    return demand;
}

/**
 * 计算统计数据
 */
function computeStats(timeSeriesData, available) {
    const stages = ['design', 'purchase', 'machine', 'elec', 'debug'];
    const stageNameMap = {
        design: '设计工程师',
        purchase: '采购工程师',
        machine: '机装工',
        elec: '电装工',
        debug: '调试工'
    };

    const summary = {};
    const gaps = [];
    let totalOverloadDays = 0;
    let peak = { date: '', stage: '', demand: 0, gap: 0 };

    stages.forEach(stage => {
        const values = timeSeriesData.map(d => d.demand[stage]);
        const max = Math.max(...values);
        const avg = values.reduce((a, b) => a + b, 0) / values.length;
        const avail = available[stage] || 0;
        const overloadCount = values.filter(v => v > avail).length;

        summary[stage] = {
            avg: Math.round(avg * 10) / 10,
            max: Math.round(max * 10) / 10,
            available: avail,
            overloadDays: overloadCount,
            loadRate: avail > 0 ? Math.round((max / avail) * 100) : (max > 0 ? 999 : 0)
        };

        if (max > avail) {
            const gap = max - avail;
            gaps.push({
                stage,
                label: stageNameMap[stage] || stage,
                demand: Math.round(max * 10) / 10,
                available: avail,
                gap: Math.round(gap * 10) / 10
            });

            // 找出该阶段峰值最大的那一天
            const peakIndex = values.indexOf(max);
            if (gap > peak.gap) {
                peak = {
                    date: timeSeriesData[peakIndex]?.date || '',
                    stage,
                    demand: Math.round(max * 10) / 10,
                    gap: Math.round(gap * 10) / 10
                };
            }
        }

        totalOverloadDays = Math.max(totalOverloadDays, overloadCount);
    });

    const totalDemand = stages.reduce((sum, s) => sum + summary[s].max, 0);
    const totalConfig = stages.reduce((sum, s) => sum + available[s], 0);

    return {
        summary,
        gaps,
        peak,
        overloadDays: totalOverloadDays,
        current: {
            demand: Math.round(totalDemand * 10) / 10,
            config: totalConfig
        },
        status: gaps.length > 0 ? 'overload' : 'normal'
    };
}

/**
 * 按天分析
 */
function analyzeByDay(projects, machineTypeMap, available, monthStr) {
    const [y, m] = monthStr.split('-').map(Number);
    const daysInMonth = getDaysInMonth(monthStr);
    const timeSeriesData = [];

    for (let d = 1; d <= daysInMonth; d++) {
        const currentDate = new Date(y, m - 1, d);
        const label = `${m}月${d}日`;
        const demand = calcDailyDemand(projects, machineTypeMap, currentDate);
        timeSeriesData.push({ date: label, demand });
    }

    const stats = computeStats(timeSeriesData, available);
    return { ...stats, timeSeriesData, granularity: 'day' };
}

/**
 * 按周分析
 */
function analyzeByWeek(projects, machineTypeMap, available, monthStr) {
    const [y, m] = monthStr.split('-').map(Number);
    const daysInMonth = getDaysInMonth(monthStr);

    // 按周分组
    const weekMap = {};
    for (let d = 1; d <= daysInMonth; d++) {
        const currentDate = new Date(y, m - 1, d);
        const monday = getWeekMonday(currentDate);
        const weekKey = `${monday.getMonth() + 1}/${monday.getDate()}`;

        if (!weekMap[weekKey]) {
            weekMap[weekKey] = { date: `第${Object.keys(weekMap).length + 1}周`, demand: { design: 0, purchase: 0, machine: 0, elec: 0, debug: 0 }, count: 0 };
        }

        const daily = calcDailyDemand(projects, machineTypeMap, currentDate);
        Object.keys(daily).forEach(stage => {
            weekMap[weekKey].demand[stage] += daily[stage];
        });
        weekMap[weekKey].count++;
    }

    // 周需求 = 周内每天需求的平均值
    const timeSeriesData = Object.values(weekMap).map(w => ({
        date: w.date,
        demand: {
            design: Math.round((w.demand.design / w.count) * 10) / 10,
            purchase: Math.round((w.demand.purchase / w.count) * 10) / 10,
            machine: Math.round((w.demand.machine / w.count) * 10) / 10,
            elec: Math.round((w.demand.elec / w.count) * 10) / 10,
            debug: Math.round((w.demand.debug / w.count) * 10) / 10
        }
    }));

    const stats = computeStats(timeSeriesData, available);
    return { ...stats, timeSeriesData, granularity: 'week' };
}

/**
 * 按月分析（总人天÷天数 = 平均每天需求）
 */
function analyzeByMonth(projects, machineTypeMap, available, monthStr) {
    const [y, m] = monthStr.split('-').map(Number);
    const daysInMonth = getDaysInMonth(monthStr);

    const totalDemand = { design: 0, purchase: 0, machine: 0, elec: 0, debug: 0 };

    for (let d = 1; d <= daysInMonth; d++) {
        const currentDate = new Date(y, m - 1, d);
        const daily = calcDailyDemand(projects, machineTypeMap, currentDate);
        Object.keys(daily).forEach(stage => {
            totalDemand[stage] += daily[stage];
        });
    }

    // 月平均每天需求
    const avgDemand = {};
    Object.keys(totalDemand).forEach(stage => {
        avgDemand[stage] = Math.round((totalDemand[stage] / daysInMonth) * 10) / 10;
    });

    const timeSeriesData = [{ date: `${m}月`, demand: avgDemand }];

    const stats = computeStats(timeSeriesData, available);
    return { ...stats, timeSeriesData, granularity: 'month' };
}

/**
 * 获取人力负荷分析
 * @param {Object} params - 查询参数
 *   - base: 基地
 *   - month: 月份 (YYYY-MM)
 *   - granularity: 统计粒度 (day/week/month)，默认 month
 * @returns {Object}
 */
function getManpowerLoadAnalysis(params) {
    const cacheKey = getLoadAnalysisCacheKey(params);
    const cached = loadAnalysisCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < LOAD_ANALYSIS_CACHE_TTL_MS) {
        return cached.data;
    }

    const { base = 'all', month, granularity = 'month' } = params;

    if (!month) {
        throw new Error('月份不能为空');
    }

    // 获取人力配置
    let available;
    if (base === 'all') {
        // 全局总览：汇总所有基地及子仓库配置
        const allBases = ['huizhou', 'liyang', 'external'];
        available = { design: 0, purchase: 0, machine: 0, elec: 0, debug: 0 };
        allBases.forEach(b => {
            const cfg = getManpowerConfigAggregate({ base: b, month });
            available.design += cfg.personnel?.design_engineer || 0;
            available.purchase += cfg.personnel?.purchase_engineer || 0;
            available.machine += cfg.personnel?.machine_installer || 0;
            available.elec += cfg.personnel?.elec_installer || 0;
            available.debug += cfg.personnel?.debugger || 0;
        });
    } else {
        // 父基地（如惠州）汇总所有子基地配置；子基地直接使用自身或继承父基地配置
        const subBases = getBaseSubBases(base);
        const isParentBase = subBases.length > 1;
        const config = isParentBase
            ? getManpowerConfigAggregate({ base, month })
            : getManpowerConfig({ base, month });
        available = {
            design: config.personnel?.design_engineer || 0,
            purchase: config.personnel?.purchase_engineer || 0,
            machine: config.personnel?.machine_installer || 0,
            elec: config.personnel?.elec_installer || 0,
            debug: config.personnel?.debugger || 0
        };
    }

    // 获取项目
    const projects = (db.getProjectsForDashboard?.('latest') || db.getAllProjects())
        .filter(project => project.lifecycle_status !== 'shipped');
    const filteredProjects = projects.filter(p => {
        if (base !== 'all' && !matchBaseFilter(p.base, base)) return false;
        return true;
    });

    const machineTypes = db.getAllMachineTypes();
    const machineTypeMap = new Map();
    machineTypes.forEach(machineType => {
        [machineType.name, machineType.short_name]
            .filter(Boolean)
            .forEach(name => machineTypeMap.set(String(name).trim(), machineType));
    });

    // 按粒度计算
    let result;
    if (granularity === 'day') {
        result = analyzeByDay(filteredProjects, machineTypeMap, available, month);
    } else if (granularity === 'week') {
        result = analyzeByWeek(filteredProjects, machineTypeMap, available, month);
    } else {
        result = analyzeByMonth(filteredProjects, machineTypeMap, available, month);
    }

    result.base = base;
    result.month = month;
    result.granularity = granularity;
    result.available = available;

    loadAnalysisCache.set(cacheKey, { data: result, timestamp: Date.now() });
    return result;
}

module.exports = {
    getManpowerLoadAnalysis
};
