/**
 * 统计辅助函数模块
 * @module stats/helpers
 */

const db = require('../../models/database');

/**
 * 获取基地列表
 * @returns {Array}
 */
function getBases() {
    const projects = db.getAllProjects();
    const bases = new Set();
    projects.forEach(p => {
        if (p.base) bases.add(p.base);
    });
    return Array.from(bases).sort();
}

/**
 * 生成季度列表
 * @param {string} startDate - 开始日期
 * @param {string} endDate - 结束日期
 * @returns {Array}
 */
function generateQuarters(startDate, endDate) {
    const quarters = [];
    let current = new Date(startDate);
    const end = new Date(endDate);

    while (current <= end) {
        const year = current.getFullYear();
        const quarter = Math.floor(current.getMonth() / 3) + 1;
        const quarterKey = `${year}-Q${quarter}`;

        const quarterStart = new Date(year, (quarter - 1) * 3, 1);
        const quarterEnd = new Date(year, quarter * 3, 0);

        quarters.push({
            key: quarterKey,
            label: `${year}年第${quarter}季度`,
            start: quarterStart.toISOString().split('T')[0],
            end: quarterEnd.toISOString().split('T')[0],
        });

        // 移动到下一季度
        current.setMonth(current.getMonth() + 3);
        current.setDate(1);
    }

    return quarters;
}

module.exports = {
    getBases,
    generateQuarters,
};
