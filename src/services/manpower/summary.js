/**
 * 人力汇总模块
 * @module manpower/summary
 */

const db = require('../../models/database');

/**
 * 获取基地人力汇总
 * @param {Object} params - 查询参数
 * @returns {Array}
 */
function getBaseManpowerSummary(params) {
    const { month } = params;
    const allConfigs = db.getAllManpowerConfig();

    let configs = allConfigs;
    if (month) {
        configs = configs.filter(c => c.month === month);
    }

    const grouped = {};

    configs.forEach(config => {
        if (!grouped[config.base]) {
            grouped[config.base] = {
                base: config.base,
                months: [],
                total_personnel: {},
                avg_working_hours: 0,
            };
        }

        grouped[config.base].months.push(config.month);

        if (config.personnel) {
            for (const [job, count] of Object.entries(config.personnel)) {
                grouped[config.base].total_personnel[job] =
                    (grouped[config.base].total_personnel[job] || 0) + count;
            }
        }

        grouped[config.base].avg_working_hours += config.working_hours || 0;
    });

    for (const base of Object.values(grouped)) {
        const monthCount = base.months.length || 1;
        base.avg_working_hours = Math.round(base.avg_working_hours / monthCount);
        base.total_headcount = Object.values(base.total_personnel).reduce((sum, count) => sum + count, 0);
    }

    return Object.values(grouped);
}

module.exports = {
    getBaseManpowerSummary,
};
