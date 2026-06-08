/**
 * 日期工具模块
 * 处理产能规划系统中的所有日期相关操作
 */

const moment = require('moment');

// 默认日期格式
const DEFAULT_DATE_FORMAT = 'YYYY-MM-DD';
const DEFAULT_DATETIME_FORMAT = 'YYYY-MM-DD HH:mm:ss';

/**
 * 解析日期字符串为Date对象
 * @param {string} dateStr - 日期字符串
 * @param {string} format - 日期格式，默认为YYYY-MM-DD
 * @returns {Date|null} Date对象或null
 */
function parseDate(dateStr, format = DEFAULT_DATE_FORMAT) {
  if (!dateStr) return null;
  const parsed = moment(dateStr, format);
  return parsed.isValid() ? parsed.toDate() : null;
}

/**
 * 格式化日期为字符串
 * @param {Date|string} date - 日期对象或字符串
 * @param {string} format - 输出格式
 * @returns {string} 格式化后的日期字符串
 */
function formatDate(date, format = DEFAULT_DATE_FORMAT) {
  if (!date) return null;
  return moment(date).format(format);
}

/**
 * 获取当前日期
 * @param {string} format - 输出格式
 * @returns {string} 当前日期字符串
 */
function getCurrentDate(format = DEFAULT_DATE_FORMAT) {
  return moment().format(format);
}

/**
 * 获取当前周次 (ISO周次格式: YYYY-Www)
 * @returns {string} 周次字符串，如 "2026-W13"
 */
function getCurrentWeek() {
  return moment().format('GGGG-[W]WW');
}

/**
 * 解析周次字符串为日期范围
 * @param {string} weekStr - 周次字符串，如 "2026-W13"
 * @returns {Object} 包含周开始和结束日期的对象
 */
function parseWeek(weekStr) {
  if (!weekStr || !/^\d{4}-W\d{1,2}$/.test(weekStr)) {
    return null;
  }
  const m = moment(weekStr, 'GGGG-[W]WW');
  if (!m.isValid()) return null;
  
  return {
    week: weekStr,
    start: m.startOf('isoWeek').format(DEFAULT_DATE_FORMAT),
    end: m.endOf('isoWeek').format(DEFAULT_DATE_FORMAT)
  };
}

/**
 * 获取日期所在的周次
 * @param {Date|string} date - 日期
 * @returns {string} 周次字符串
 */
function getWeekByDate(date) {
  if (!date) return null;
  return moment(date).format('GGGG-[W]WW');
}

/**
 * 添加天数到日期
 * @param {Date|string} date - 原始日期
 * @param {number} days - 要添加的天数
 * @returns {Date} 新的日期对象
 */
function addDays(date, days) {
  return moment(date).add(days, 'days').toDate();
}

/**
 * 计算两个日期之间的天数差
 * @param {Date|string} date1 - 日期1
 * @param {Date|string} date2 - 日期2
 * @returns {number} 天数差
 */
function diffDays(date1, date2) {
  const d1 = moment(date1);
  const d2 = moment(date2);
  return d1.diff(d2, 'days');
}

/**
 * 判断日期是否在指定范围内
 * @param {Date|string} date - 要判断的日期
 * @param {Date|string} start - 开始日期
 * @param {Date|string} end - 结束日期
 * @returns {boolean}
 */
function isDateInRange(date, start, end) {
  const d = moment(date);
  const s = moment(start);
  const e = moment(end);
  return d.isBetween(s, e, null, '[]');
}

/**
 * 获取月份的第一天和最后一天
 * @param {string} yearMonth - 年月字符串，如 "2026-04"
 * @returns {Object} 包含月初和月末的对象
 */
function getMonthRange(yearMonth) {
  const m = moment(yearMonth, 'YYYY-MM');
  if (!m.isValid()) return null;
  
  return {
    month: yearMonth,
    start: m.startOf('month').format(DEFAULT_DATE_FORMAT),
    end: m.endOf('month').format(DEFAULT_DATE_FORMAT)
  };
}

/**
 * 生成时间段内的所有周次
 * @param {string} startDate - 开始日期
 * @param {string} endDate - 结束日期
 * @returns {Array} 周次数组
 */
function getWeeksInRange(startDate, endDate) {
  const weeks = [];
  let current = moment(startDate).startOf('isoWeek');
  const end = moment(endDate);
  
  while (current.isSameOrBefore(end)) {
    weeks.push(current.format('GGGG-[W]WW'));
    current.add(1, 'week');
  }
  
  return weeks;
}

/**
 * 生成时间段内的所有月份
 * @param {string} startDate - 开始日期
 * @param {string} endDate - 结束日期
 * @returns {Array} 月份数组
 */
function getMonthsInRange(startDate, endDate) {
  const months = [];
  let current = moment(startDate).startOf('month');
  const end = moment(endDate);
  
  while (current.isSameOrBefore(end)) {
    months.push(current.format('YYYY-MM'));
    current.add(1, 'month');
  }
  
  return months;
}

/**
 * 判断日期是否有效
 * @param {string} dateStr - 日期字符串
 * @returns {boolean}
 */
function isValidDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return false;
  // 使用严格模式避免fallback警告
  const m = moment(dateStr, ['YYYY-MM-DD', 'YYYY/MM/DD', moment.ISO_8601], true);
  return m.isValid();
}

/**
 * 标准化日期字符串（处理各种格式）
 * @param {string} dateStr - 日期字符串
 * @returns {string|null} 标准化的日期字符串
 */
function normalizeDate(dateStr) {
  if (!dateStr) return null;
  
  // 尝试多种格式
  const formats = ['YYYY-MM-DD', 'YYYY/MM/DD', 'MM/DD/YYYY', 'DD/MM/YYYY', 'YYYYMMDD'];
  const m = moment(dateStr, formats, true);
  
  if (m.isValid()) {
    return m.format(DEFAULT_DATE_FORMAT);
  }
  
  // 尝试Excel日期数字格式
  if (typeof dateStr === 'number' || !isNaN(parseFloat(dateStr))) {
    const excelDate = moment('1899-12-30').add(parseFloat(dateStr), 'days');
    if (excelDate.isValid()) {
      return excelDate.format(DEFAULT_DATE_FORMAT);
    }
  }
  
  return null;
}

module.exports = {
  parseDate,
  formatDate,
  getCurrentDate,
  getCurrentWeek,
  parseWeek,
  getWeekByDate,
  addDays,
  diffDays,
  isDateInRange,
  getMonthRange,
  getWeeksInRange,
  getMonthsInRange,
  isValidDate,
  normalizeDate,
  DEFAULT_DATE_FORMAT,
  DEFAULT_DATETIME_FORMAT
};
