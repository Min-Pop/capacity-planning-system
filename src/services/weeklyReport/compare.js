/**
 * 周报对比模块
 * 处理多周数据对比分析
 */

const { getWeeklyReportByWeek } = require('./query');

/**
 * 对比多周数据
 * @param {Object} params - 对比参数
 * @returns {Object}
 */
function compareWeeks(params) {
  const { weekNumbers, base = 'all' } = params;
  
  if (!Array.isArray(weekNumbers) || weekNumbers.length < 2) {
    throw new Error('至少需要选择两周进行对比');
  }
  
  const comparisons = [];
  
  for (const week of weekNumbers) {
    const report = getWeeklyReportByWeek({ weekNumber: week, base });
    if (report) {
      comparisons.push({
        week_number: week,
        summary: report.summary,
        load_analysis: report.load_analysis
      });
    }
  }
  
  const trends = calculateTrends(comparisons);
  
  return {
    base,
    comparisons,
    trends
  };
}

/**
 * 计算趋势
 * @param {Array} comparisons - 对比数据
 * @returns {Object}
 */
function calculateTrends(comparisons) {
  if (comparisons.length < 2) return null;
  
  const first = comparisons[0];
  const last = comparisons[comparisons.length - 1];
  
  return {
    total_projects: last.summary.total_projects - first.summary.total_projects,
    machine_load: last.load_analysis.machine.total - first.load_analysis.machine.total,
    elec_load: last.load_analysis.elec.total - first.load_analysis.elec.total,
    debug_load: last.load_analysis.debug.total - first.load_analysis.debug.total
  };
}

module.exports = {
  compareWeeks
};
