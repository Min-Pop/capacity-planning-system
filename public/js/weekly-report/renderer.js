/**
 * 周报页面 - 渲染器
 * 负责渲染表格单元格内容
 */

const WeeklyRenderer = {
    /**
     * 渲染节点变化（紧凑小卡片样式）
     */
    renderNodeChange(nodeName, oldDate, newDate, isDelayed) {
        const WeeklyReportUtils = window.WeeklyReportUtils;
        const oldStr = WeeklyReportUtils.formatDate(oldDate) || '--';
        const newStr = WeeklyReportUtils.formatDate(newDate) || '--';
        const diffClass = isDelayed ? 'delayed' : 'advanced';
        const diffSign = isDelayed ? '+' : '-';
        const diffDays = WeeklyReportUtils.getDaysDiff(oldDate, newDate);
        
        // 紧凑小卡片样式
        return `
            <div class="node-card ${diffClass}">
                <div class="node-card-header">
                    <span class="node-card-name">${nodeName}</span>
                    <span class="node-card-badge">${diffSign}${diffDays}天</span>
                </div>
                <div class="node-card-dates">
                    <span class="date-old">${oldStr}</span>
                    <span class="arrow">→</span>
                    <span class="date-new">${newStr}</span>
                </div>
            </div>
        `;
    },
    
    /**
     * 渲染所有节点（新增/移除项目）
     */
    renderAllNodes(proj, isRemoved) {
        const WeeklyReportUtils = window.WeeklyReportUtils;
        const nodes = [
            { name: 'BOM', field: 'design_end' },
            { name: '机开', field: 'machine_install_start' },
            { name: '机完', field: 'machine_install_end' },
            { name: '调试', field: 'debug_end' },
            { name: '出货', field: 'ship_plan_date' }
        ];
        
        const items = nodes.map(node => {
            const value = proj[node.field];
            if (!value || value === '--' || value === '无') return '';
            
            const dateStr = WeeklyReportUtils.formatDate(value);
            const style = isRemoved 
                ? 'text-decoration: line-through; color: #64748b;' 
                : 'color: #38bdf8;';
            
            return `
                <span class="node-item">
                    <span class="node-label">${node.name}:</span>
                    <span class="node-value" style="${style}">${dateStr}</span>
                </span>
            `;
        }).filter(s => s);
        
        return `<div class="nodes-list">${items.join('')}</div>`;
    },
    
    /**
     * 渲染变化详情单元格
     */
    renderChangeDetail(group) {
        if (group.types.has('added')) {
            return this.renderAllNodes(group.proj, false);
        }
        
        if (group.types.has('removed')) {
            return this.renderAllNodes(group.proj, true);
        }
        
        if (group.changes.length > 0) {
            return group.changes.map(c => 
                this.renderNodeChange(c.name || '日期', c.oldDate, c.newDate, c.isDelayed)
            ).join('');
        }
        
        return '-';
    },
    
    /**
     * 渲染统计卡片
     */
    renderStats(container, stats) {
        const { added, removed, delayed, advanced, unchanged } = stats;
        
        container.innerHTML = `
            <div class="change-card added">
                <div class="label">🆕 新增项目</div>
                <div class="value">${added}</div>
            </div>
            <div class="change-card removed">
                <div class="label">🗑️ 移除项目</div>
                <div class="value">${removed}</div>
            </div>
            <div class="change-card delayed">
                <div class="label">⏰ 日期延后</div>
                <div class="value">${delayed}</div>
            </div>
            <div class="change-card advanced">
                <div class="label">🚀 日期提前</div>
                <div class="value">${advanced}</div>
            </div>
            <div class="change-card unchanged">
                <div class="label">✓ 无变化</div>
                <div class="value">${unchanged}</div>
            </div>
        `;
    },
    
    /**
     * 渲染周次选项
     */
    renderWeekOptions(select, weeks, selectedWeek) {
        const WeeklyReportUtils = window.WeeklyReportUtils;
        
        select.innerHTML = weeks.map(week => {
            const selected = week === selectedWeek ? 'selected' : '';
            const dateRange = WeeklyReportUtils.getWeekDateRangeFromWeekStr(week);
            return `<option value="${week}" ${selected}>${week.replace('-W', '年第')} (${dateRange})</option>`;
        }).join('');
    }
};

// 挂载到全局
window.WeeklyRenderer = WeeklyRenderer;

// 兼容模块导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = WeeklyRenderer;
}
