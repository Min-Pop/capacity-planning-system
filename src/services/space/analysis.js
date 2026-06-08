/**
 * 厂房空间分析服务
 * 计算各基地每月设备占用厂房空间需求与容量对比
 */

const db = require('../../models/database');
const moment = require('moment');

/**
 * 获取月份的起止日期
 * @param {number} year 
 * @param {number} month 1-12
 */
function getMonthRange(year, month) {
    const start = moment(`${year}-${String(month).padStart(2, '0')}-01`);
    const end = start.clone().endOf('month');
    return { start: start.toDate(), end: end.toDate() };
}

/**
 * 判断项目在某月份是否在厂
 * 逻辑：机装开始时间 <= 月末 且 计划发货时间 >= 月初
 * @param {Object} project 
 * @param {Date} monthStart 
 * @param {Date} monthEnd 
 */
function isProjectInFactory(project, monthStart, monthEnd) {
    const installStart = project.machine_install_start
        ? moment(project.machine_install_start)
        : (project.imported_at ? moment(project.imported_at) : null);
    
    const shipDate = project.ship_plan_date
        ? moment(project.ship_plan_date)
        : null;

    // 无机装开始时间，视为不在厂
    if (!installStart || !installStart.isValid()) {
        return false;
    }

    // 机装开始时间 > 月末，说明该月还未开始机装
    if (installStart.isAfter(monthEnd)) {
        return false;
    }

    // 有计划发货时间且 < 月初，说明该月之前已发货
    if (shipDate && shipDate.isValid() && shipDate.isBefore(monthStart)) {
        return false;
    }

    return true;
}

/**
 * 判断是否为外包（不占用厂房空间）
 */
function isOutsource(base) {
    if (!base) return false;
    const b = String(base).trim();
    return b === '外包' || b === 'external' || b === 'outsource';
}

/**
 * 计算厂房空间分析
 * @param {number} year 年份，默认当前年
 * @param {string} baseFilter 基地过滤，默认全部
 */
function calculateSpaceAnalysis(year, baseFilter) {
    const targetYear = year || moment().year();
    const projects = db.getProjectsForDashboard?.('latest') || db.getAllProjects();
    const spaceConfigs = db.getAllSpaceConfig();

    // 获取所有相关基地（排除外包）
    const bases = new Set();
    projects.forEach(p => {
        if (!isOutsource(p.base) && p.base) bases.add(String(p.base).trim());
    });
    // 确保配置中的基地也在列表中（排除外包）
    spaceConfigs.forEach(c => {
        if (!isOutsource(c.base)) bases.add(c.base);
    });

    let targetBases = Array.from(bases);
    if (baseFilter && baseFilter !== 'all') {
        targetBases = targetBases.filter(b => b === baseFilter);
    }

    const results = [];

    for (let month = 1; month <= 12; month++) {
        const { start, end } = getMonthRange(targetYear, month);
        const monthStr = `${targetYear}-${String(month).padStart(2, '0')}`;

        targetBases.forEach(base => {
            // 统计该基地该月在厂的设备数量（按原始 base 精确匹配）
            const deviceCount = projects
                .filter(p => String(p.base).trim() === base && isProjectInFactory(p, start, end))
                .reduce((sum, project) => sum + (Number(project.quantity) || 1), 0);

            // 获取该基地的空间配置（精确匹配）
            const config = spaceConfigs.find(c => c.base === base && c.year === targetYear);
            // 如果没找到精确配置，但 base 包含"惠州"，默认使用 180
            const defaultSpacePerUnit = base.includes('惠州') ? 180 : base.includes('溧阳') ? 150 : 0;
            const spacePerUnit = config?.spacePerUnit || defaultSpacePerUnit;

            // 按月读取容量（支持借调导致每月容量变化）
            let totalCapacity = 0;
            if (config?.monthlyCapacity && Array.isArray(config.monthlyCapacity)) {
                totalCapacity = config.monthlyCapacity[month - 1] || 0;
            } else if (config?.totalCapacity) {
                totalCapacity = config.totalCapacity;
            }

            const demandSpace = deviceCount * spacePerUnit;
            const utilizationRate = totalCapacity > 0 ? (demandSpace / totalCapacity * 100) : 0;
            const surplus = totalCapacity - demandSpace;

            results.push({
                month: monthStr,
                monthNum: month,
                base,
                deviceCount,
                spacePerUnit,
                demandSpace,
                totalCapacity,
                utilizationRate: parseFloat(utilizationRate.toFixed(2)),
                surplus,
                status: utilizationRate > 100 ? 'overflow' : utilizationRate > 80 ? 'warning' : 'normal'
            });
        });
    }

    return results;
}

/**
 * 获取基地空间配置汇总
 */
function getSpaceConfigSummary(year) {
    const targetYear = year || moment().year();
    const configs = db.getAllSpaceConfig().filter(c => c.year === targetYear);
    return configs.map(c => ({
        base: c.base,
        spacePerUnit: c.spacePerUnit,
        totalCapacity: c.totalCapacity,
        year: c.year
    }));
}

module.exports = {
    calculateSpaceAnalysis,
    getSpaceConfigSummary
};
