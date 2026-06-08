/**
 * 周报对比页面 - 主入口
 * 整合所有模块，初始化页面
 */

class WeeklyReportPage {
    constructor() {
        this.currentData = null;
        this.filterComponent = null;
        this.viewManager = null;
        
        this.init();
    }
    
    async init() {
        // 检查登录
        if (!this.checkAuth()) return;
        
        // 初始化 UI
        this.initUI();
        
        // 加载周次选项
        await this.loadWeekOptions();
        
        // 初始化筛选组件
        this.initFilter();
        
        // 初始化视图管理
        this.initViewManager();
        
        // 恢复筛选按钮状态
        this.restoreFilterState();
    }
    
    checkAuth() {
        const token = localStorage.getItem('auth_token');
        if (!token) {
            window.location.href = '/';
            return false;
        }
        
        // 显示用户名
        const userInfo = localStorage.getItem('user_info');
        if (userInfo) {
            const user = JSON.parse(userInfo);
            document.getElementById('userName').textContent = user.username || 'admin';
        }
        
        return true;
    }
    
    initUI() {
        // 绑定对比按钮
        document.querySelector('.compare-btn').addEventListener('click', () => this.compare());
        
        // 绑定导出按钮
        document.querySelector('.export-btn')?.addEventListener('click', () => this.export());
    }
    
    async loadWeekOptions() {
        try {
            const weeks = await WeeklyReportAPI.getWeekOptions();
            
            if (weeks.length === 0) {
                const emptyOption = '<option value="">请先导入数据</option>';
                document.getElementById('baseWeek').innerHTML = emptyOption;
                document.getElementById('compareWeek').innerHTML = emptyOption;
                return;
            }
            
            const baseWeek = weeks[0];
            const compareWeek = weeks[1] || weeks[0];
            
            WeeklyRenderer.renderWeekOptions(document.getElementById('baseWeek'), weeks, baseWeek);
            WeeklyRenderer.renderWeekOptions(document.getElementById('compareWeek'), weeks, compareWeek);
            
        } catch (error) {
            console.error('加载周次列表失败:', error);
            const errorOption = '<option value="">加载失败</option>';
            document.getElementById('baseWeek').innerHTML = errorOption;
            document.getElementById('compareWeek').innerHTML = errorOption;
        }
    }
    
    initFilter() {
        // 列定义
        const columns = [
            { key: 'type', label: '类型', getOptions: () => this.getTypeOptions() },
            { key: 'customer', label: '客户', getOptions: () => this.getFieldOptions('customer') },
            { key: 'base', label: '基地', getOptions: () => this.getFieldOptions('base') },
            { key: 'region', label: '区域', getOptions: () => this.getFieldOptions('region') }
        ];
        
        // 初始化 Excel 筛选组件
        this.filterComponent = new ExcelFilter({
            container: '#filterBar',
            columns: columns,
            storageKey: 'weeklyReportFilter',
            onChange: (filters) => this.onFilterChange(filters)
        });
        
        // 搜索框
        document.getElementById('filterSearch')?.addEventListener('keyup', () => {
            this.applyFilters();
        });
    }
    
    initViewManager() {
        this.viewManager = new ViewManager({
            storageKey: 'weeklyReportViews',
            container: '#viewManager',
            onLoad: (config) => this.onViewLoad(config),
            getCurrentConfig: () => this.getCurrentConfig()
        });
    }
    
    getTypeOptions() {
        if (!this.currentData) {
            console.log('[getTypeOptions] 无数据');
            return [];
        }
        
        const changes = this.currentData.changes || {};
        const added = (changes.added || []).length;
        const removed = (changes.removed || []).length;
        const changed = changes.changed || [];
        
        const delayed = changed.filter(c => 
            c.node_changes?.some(n => n.type === 'delayed')
        ).length;
        
        const advanced = changed.filter(c => 
            c.node_changes?.some(n => n.type === 'advanced')
        ).length;
        
        console.log('[getTypeOptions]', { added, removed, delayed, advanced });
        
        return [
            { value: 'added', label: '🆕 新增', count: added },
            { value: 'removed', label: '🗑️ 移除', count: removed },
            { value: 'delayed', label: '⏰ 延后', count: delayed },
            { value: 'advanced', label: '🚀 提前', count: advanced }
        ];
    }
    
    getFieldOptions(field) {
        if (!this.currentData) return [];
        
        const changes = this.currentData.changes || {};
        const allItems = [
            ...(changes.added || []),
            ...(changes.removed || []),
            ...(changes.changed || [])
        ];
        
        const counts = {};
        allItems.forEach(item => {
            const value = item[field] || '未知';
            counts[value] = (counts[value] || 0) + 1;
        });
        
        return Object.entries(counts)
            .sort((a, b) => b[1] - a[1])
            .map(([value, count]) => ({ value, label: value, count }));
    }
    
    async compare() {
        const baseWeek = document.getElementById('baseWeek').value;
        const compareWeek = document.getElementById('compareWeek').value;
        
        if (!baseWeek || !compareWeek) {
            alert('请选择基准周和对比周');
            return;
        }
        
        if (baseWeek === compareWeek) {
            alert('请选择不同的周次进行对比');
            return;
        }
        
        const btn = document.querySelector('.compare-btn');
        btn.textContent = '对比中...';
        btn.disabled = true;
        
        try {
            this.currentData = await WeeklyReportAPI.compareWeeks(baseWeek, compareWeek);
            this.onDataLoaded();
        } catch (error) {
            console.error('对比失败:', error);
            alert('对比失败: ' + error.message);
        } finally {
            btn.textContent = '生成对比';
            btn.disabled = false;
        }
    }
    
    onDataLoaded() {
        if (!this.currentData) return;
        
        const changes = this.currentData.changes || {};
        const added = changes.added || [];
        const removed = changes.removed || [];
        const changed = changes.changed || [];
        
        // 更新统计卡片
        const { delayed, advanced } = WeeklyDataProcessor.countChanges(changed);
        const totalChanged = added.length + removed.length + changed.length;
        const unchanged = Math.max(0, (this.currentData.base_project_count || 0) - totalChanged);
        
        WeeklyRenderer.renderStats(document.getElementById('changeStats'), {
            added: added.length,
            removed: removed.length,
            delayed,
            advanced,
            unchanged
        });
        
        // 更新徽章
        document.getElementById('totalBadge').textContent = `${totalChanged}项变化`;
        
        // 强制刷新筛选组件的选项缓存（如果有）
        if (this.filterComponent) {
            this.filterComponent.filterOptions = {};
        }
        
        // 应用筛选（会触发渲染）
        this.applyFilters();
    }
    
    applyFilters() {
        if (!this.currentData) return;
        
        const changes = this.currentData.changes || {};
        const added = changes.added || [];
        const removed = changes.removed || [];
        const changed = changes.changed || [];
        
        // 分组
        let groups = WeeklyDataProcessor.groupProjects(added, removed, changed);
        console.log('[分组后]', groups.length, '项，其中added项:', groups.filter(g => g.types.has('added')).length);
        
        // 筛选（转换键名以匹配 filterProjects 的期望）
        const savedFilters = this.filterComponent.getAllSavedValues();
        const filters = {
            selectedTypes: savedFilters.type || [],
            selectedCustomers: savedFilters.customer || [],
            selectedBases: savedFilters.base || [],
            selectedRegions: savedFilters.region || [],
            selectedContracts: savedFilters.contract || [],
            selectedProcesses: savedFilters.process || [],
            searchText: document.getElementById('filterSearch')?.value?.toLowerCase() || ''
        };
        console.log('[筛选条件]', filters, '总项目数:', groups.length);
        groups = WeeklyDataProcessor.filterProjects(groups, filters);
        console.log('[筛选后]', groups.length, '项');
        
        // 排序
        groups = WeeklyDataProcessor.sortProjects(groups);
        
        // 更新筛选结果显示
        const totalGroups = WeeklyDataProcessor.groupProjects(added, removed, changed).length;
        const filterResult = document.getElementById('filterResult');
        if (groups.length < totalGroups) {
            filterResult.textContent = `显示 ${groups.length} / ${totalGroups} 项`;
        } else {
            filterResult.textContent = `共 ${totalGroups} 项`;
        }
        
        // 渲染表格
        this.renderTable(groups);
    }
    
    renderTable(groups) {
        const tbody = document.querySelector('#dataTable tbody');
        
        if (groups.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="empty-cell">无符合筛选条件的数据</td></tr>`;
            return;
        }
        
        tbody.innerHTML = groups.map(group => {
            const mainType = WeeklyDataProcessor.getMainType(group);
            const changeCount = group.changes.length;
            
            return `
                <tr>
                    <td>${WeeklyDataProcessor.getChangeTypeLabel(mainType, changeCount)}</td>
                    <td><strong>${group.customer}</strong></td>
                    <td>${group.base}</td>
                    <td>${group.region}</td>
                    <td class="contract-no">${group.contract_no}</td>
                    <td>${group.process_name}</td>
                    <td>${WeeklyRenderer.renderChangeDetail(group)}</td>
                </tr>
            `;
        }).join('');
    }
    
    onFilterChange(filters) {
        console.log('[筛选变化]', filters);
        this.applyFilters();
    }
    
    onViewLoad(config) {
        // 恢复筛选
        Object.entries(config).forEach(([key, values]) => {
            this.filterComponent.saveValues(key, values);
        });
        
        // 恢复搜索
        if (config.searchText) {
            document.getElementById('filterSearch').value = config.searchText;
        }
        
        // 应用
        this.filterComponent.restoreState();
        this.applyFilters();
    }
    
    getCurrentConfig() {
        const config = this.filterComponent.getAllSavedValues();
        config.searchText = document.getElementById('filterSearch')?.value || '';
        return config;
    }
    
    restoreFilterState() {
        this.filterComponent.restoreState();
    }
    
    clearFilters() {
        this.filterComponent.clear();
        document.getElementById('filterSearch').value = '';
        this.applyFilters();
    }
    
    async export() {
        const baseWeek = document.getElementById('baseWeek').value;
        if (!baseWeek) {
            alert('请先选择基准周');
            return;
        }
        
        try {
            await WeeklyReportAPI.exportExcel(baseWeek);
        } catch (error) {
            alert('导出失败: ' + error.message);
        }
    }
    
    logout() {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_info');
        window.location.href = '/';
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    window.weeklyReportPage = new WeeklyReportPage();
});
