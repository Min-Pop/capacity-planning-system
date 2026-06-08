/**
 * 公共 API 封装
 * 供所有 HTML 页面复用
 */

const CommonAPI = {
  baseURL: '/api',

  /**
   * 清空所有历史数据
   * @returns {Promise<Object>}
   */
  async clearAllHistory() {
    const response = await fetch(`${this.baseURL}/upload-real/clear-all`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ confirm: 'yes' })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || '清空失败');
    }
    
    return await response.json();
  },

  /**
   * 获取导入历史列表
   * @returns {Promise<Object>}
   */
  async getImportHistory() {
    const response = await fetch(`${this.baseURL}/upload-real/history`);
    if (!response.ok) {
      throw new Error('获取历史失败');
    }
    return await response.json();
  },

  /**
   * 按周次删除数据
   * @param {string} weekNumber - 周次
   * @returns {Promise<Object>}
   */
  async clearWeekData(weekNumber) {
    const response = await fetch(`${this.baseURL}/upload-real/clear-by-week`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ weekNumber })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || '清空失败');
    }
    
    return await response.json();
  },

  /**
   * 对比两周数据
   * @param {string} baseWeek - 基准周
   * @param {string} compareWeek - 对比周
   * @returns {Promise<Object>}
   */
  async compareWeeks(baseWeek, compareWeek) {
    const response = await fetch(`${this.baseURL}/week-data/compare`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ base_week: baseWeek, compare_week: compareWeek })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || '对比失败');
    }
    
    return await response.json();
  }
};
