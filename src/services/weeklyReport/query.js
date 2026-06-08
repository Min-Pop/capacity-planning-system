/**
 * 周报查询模块
 * 处理周报查询相关功能
 */

const db = require('../../models/database');
const { generateWeeklyReport } = require('./generator');

/**
 * 获取周报
 * @param {string} id - 周报ID
 * @returns {Object|null}
 */
function getWeeklyReport(id) {
  return db.getWeeklyReportById(id);
}

/**
 * 根据周次获取周报
 * @param {Object} params - 查询参数
 * @returns {Object|null}
 */
function getWeeklyReportByWeek(params) {
  const { weekNumber, base = 'all' } = params;
  
  const reports = db.getAllWeeklyReports();
  const report = reports.find(r => r.week_number === weekNumber && r.base === base);
  
  if (!report) {
    return generateWeeklyReport({ weekNumber, base });
  }
  
  return report;
}

/**
 * 获取周报列表
 * @param {Object} params - 查询参数
 * @returns {Array}
 */
function getWeeklyReportList(params = {}) {
  let reports = db.getAllWeeklyReports();
  
  if (params.base) {
    reports = reports.filter(r => r.base === params.base);
  }
  
  if (params.weekNumber) {
    reports = reports.filter(r => r.week_number === params.weekNumber);
  }
  
  reports.sort((a, b) => b.week_number.localeCompare(a.week_number));
  
  return reports.map(r => ({
    id: r.id,
    week_number: r.week_number,
    base: r.base,
    period: r.period,
    generated_at: r.generated_at,
    summary: r.summary
  }));
}

module.exports = {
  getWeeklyReport,
  getWeeklyReportByWeek,
  getWeeklyReportList
};
