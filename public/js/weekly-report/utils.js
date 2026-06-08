/**
 * 周报页面 - 工具函数
 * 纯函数，无副作用
 */

const WeeklyReportUtils = {
    /**
     * 格式化日期
     * @param {string} dateStr - 日期字符串
     * @returns {string|null} - 格式化后的日期或null
     */
    formatDate(dateStr) {
        if (!dateStr || dateStr === '--' || dateStr === '无') return null;
        if (dateStr.includes('T')) {
            return dateStr.split('T')[0];
        }
        return dateStr;
    },
    
    /**
     * 计算日期差（天数）
     * @param {string} oldDate - 旧日期
     * @param {string} newDate - 新日期
     * @returns {number} - 天数差
     */
    getDaysDiff(oldDate, newDate) {
        const oldTime = new Date(oldDate).getTime();
        const newTime = new Date(newDate).getTime();
        return Math.abs(Math.ceil((newTime - oldTime) / (1000 * 60 * 60 * 24)));
    },
    
    /**
     * 解析周次字符串获取日期范围
     * @param {string} weekStr - 周次字符串（如 2026-W14）
     * @returns {string} - 日期范围（如 03/30-04/05）
     */
    getWeekDateRangeFromWeekStr(weekStr) {
        // 格式: 2026-W14
        const match = weekStr.match(/(\d{4})-W(\d{2})/);
        if (!match) return '--/--';
        
        const year = parseInt(match[1]);
        const week = parseInt(match[2]);
        
        // ISO周次标准计算
        const jan4 = new Date(year, 0, 4);
        const jan4Day = jan4.getDay() || 7;
        const firstMonday = new Date(year, 0, 4 - (jan4Day - 1));
        
        const weekStart = new Date(firstMonday);
        weekStart.setDate(firstMonday.getDate() + (week - 1) * 7);
        
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        
        const formatDateInternal = (date) => {
            const m = (date.getMonth() + 1).toString().padStart(2, '0');
            const d = date.getDate().toString().padStart(2, '0');
            return `${m}/${d}`;
        };
        
        return `${formatDateInternal(weekStart)}-${formatDateInternal(weekEnd)}`;
    },
    
    /**
     * 获取变化类型标签
     * @param {string} type - 类型 (added/removed/delayed/advanced)
     * @param {number} count - 数量
     * @returns {string} - HTML标签
     */
    getChangeTypeLabel(type, count) {
        const labels = {
            'added': { text: '🆕 新增', class: 'added' },
            'removed': { text: '🗑️ 移除', class: 'removed' },
            'delayed': { text: count > 1 ? `⏰ 延后(${count}项)` : '⏰ 延后', class: 'delayed' },
            'advanced': { text: count > 1 ? `🚀 提前(${count}项)` : '🚀 提前', class: 'advanced' },
            'unchanged': { text: '✓ 无变化', class: 'unchanged' }
        };
        const label = labels[type] || { text: type, class: '' };
        return `<span class="change-tag ${label.class}">${label.text}</span>`;
    },
    
    /**
     * 生成多个变化类型标签（用于同时有提前和延后的情况）
     * @param {Object} group - 项目组
     * @returns {string} - HTML标签
     */
    getChangeTypeLabels(group) {
        // 新增/移除项目只显示一个标签
        if (group.types.has('added')) {
            return this.getChangeTypeLabel('added', 1);
        }
        if (group.types.has('removed')) {
            return this.getChangeTypeLabel('removed', 1);
        }
        
        // 变化项目，按类型分组统计
        const delayedCount = group.changes.filter(c => c.isDelayed).length;
        const advancedCount = group.changes.filter(c => !c.isDelayed).length;
        
        let labels = [];
        if (delayedCount > 0) {
            labels.push(this.getChangeTypeLabel('delayed', delayedCount));
        }
        if (advancedCount > 0) {
            labels.push(this.getChangeTypeLabel('advanced', advancedCount));
        }
        
        return labels.join(' ') || this.getChangeTypeLabel('changed', 0);
    }
};

// 挂载到全局，供其他模块使用
window.WeeklyReportUtils = WeeklyReportUtils;

// 兼容模块导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = WeeklyReportUtils;
}
