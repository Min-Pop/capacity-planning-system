/**
 * 周报服务 Barrel 导出
 * @module weeklyReport
 */

const { generateWeeklyReport } = require('./generator');
const { getWeeklyReport, getWeeklyReportByWeek, getWeeklyReportList } = require('./query');
const { compareWeeks } = require('./compare');

module.exports = {
  // 生成
  generateWeeklyReport,
  
  // 查询
  getWeeklyReport,
  getWeeklyReportByWeek,
  getWeeklyReportList,
  
  // 对比
  compareWeeks
};
