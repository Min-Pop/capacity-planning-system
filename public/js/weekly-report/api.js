/**
 * 周报页面 - API 调用模块
 */

const WeeklyReportAPI = {
    /**
     * 获取周次列表
     */
    async getWeekOptions() {
        const response = await fetch('/api/upload-real/history');
        const result = await response.json();
        
        if (!result.success || !result.data || result.data.length === 0) {
            return [];
        }
        
        const weeks = result.data
            .map(item => item.weekNumber)
            .filter(w => w && w !== '未知');
        
        weeks.sort((a, b) => b.localeCompare(a));
        return weeks;
    },
    
    /**
     * 对比两周数据
     */
    async compareWeeks(baseWeek, compareWeek) {
        const response = await fetch('/api/week-data/compare', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                base_week: baseWeek,
                compare_week: compareWeek
            })
        });
        
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || result.message || '对比失败');
        }
        
        return result;
    },
    
    /**
     * 导出周报 Excel
     */
    async exportExcel(baseWeek) {
        const response = await fetch(`/api/export/weekly-report/${baseWeek}`);
        
        if (!response.ok) {
            throw new Error(`导出失败: ${response.statusText}`);
        }
        
        const contentDisposition = response.headers.get('content-disposition');
        let filename = `周报_${baseWeek}.xlsx`;
        if (contentDisposition) {
            const match = contentDisposition.match(/filename="?(.+?)"?$/);
            if (match) {
                filename = decodeURIComponent(match[1]);
            }
        }
        
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    }
};

// 挂载到全局
window.WeeklyReportAPI = WeeklyReportAPI;

// 兼容模块导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = WeeklyReportAPI;
}
