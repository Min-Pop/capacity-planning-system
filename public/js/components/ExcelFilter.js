/**
 * Excel风格筛选组件
 * 可在任何页面复用
 * 
 * 使用示例：
 * const filter = new ExcelFilter({
 *   container: '#filterContainer',
 *   columns: [
 *     { key: 'type', label: '类型', options: [...] },
 *     { key: 'customer', label: '客户', options: [...] }
 *   ],
 *   onChange: (selectedValues) => { ... }
 * });
 */

class ExcelFilter {
    constructor(options) {
        this.container = document.querySelector(options.container);
        this.columns = options.columns || [];
        this.onChange = options.onChange || (() => {});
        this.storageKey = options.storageKey || 'excelFilter';
        
        this.currentFilter = null;
        this.filterOptions = {};
        
        this.init();
    }
    
    init() {
        this.render();
        this.bindEvents();
        this.restoreState();
    }
    
    render() {
        this.container.innerHTML = `
            <div class="excel-filter-bar">
                ${this.columns.map(col => `
                    <div class="filter-item" data-column="${col.key}">
                        <span class="filter-label">${col.label}</span>
                        <span class="filter-icon" data-column="${col.key}">▼</span>
                    </div>
                `).join('')}
            </div>
            <div class="excel-filter-modal" style="display: none;">
                <div class="excel-filter-panel">
                    <div class="filter-header">
                        <span class="filter-title">筛选</span>
                        <button class="filter-close">×</button>
                    </div>
                    <div class="filter-search">
                        <input type="text" placeholder="搜索..." />
                    </div>
                    <div class="filter-actions">
                        <label><input type="checkbox" class="select-all"> 全选</label>
                        <button class="btn-invert">反选</button>
                    </div>
                    <div class="filter-list"></div>
                    <div class="filter-footer">
                        <button class="btn-cancel">取消</button>
                        <button class="btn-confirm">确定</button>
                    </div>
                </div>
            </div>
        `;
        
        this.modal = this.container.querySelector('.excel-filter-modal');
        this.panel = this.container.querySelector('.excel-filter-panel');
        this.list = this.container.querySelector('.filter-list');
        this.searchInput = this.container.querySelector('.filter-search input');
        this.selectAllCheckbox = this.container.querySelector('.select-all');
    }
    
    bindEvents() {
        // 点击筛选项打开弹窗
        this.container.querySelectorAll('.filter-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const column = item.dataset.column;
                this.openFilter(column, item);
            });
        });
        
        // 关闭弹窗
        this.container.querySelector('.filter-close').addEventListener('click', () => this.close());
        this.container.querySelector('.btn-cancel').addEventListener('click', () => this.close());
        
        // 确认筛选
        this.container.querySelector('.btn-confirm').addEventListener('click', () => this.confirm());
        
        // 全选/反选
        this.selectAllCheckbox.addEventListener('change', () => this.toggleSelectAll());
        this.container.querySelector('.btn-invert').addEventListener('click', () => this.invertSelection());
        
        // 搜索
        this.searchInput.addEventListener('input', () => this.filterOptions());
        
        // 点击外部关闭
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) this.close();
        });
    }
    
    openFilter(columnKey, triggerElement) {
        this.currentFilter = columnKey;
        const column = this.columns.find(c => c.key === columnKey);
        
        this.container.querySelector('.filter-title').textContent = `${column.label}筛选`;
        
        // 获取选项（支持 options 数组或 getOptions 函数）
        let options = column.options || column.getOptions || [];
        if (typeof options === 'function') {
            options = options();
        }
        
        this.filterOptions[columnKey] = options;
        this.renderOptions(options);
        this.positionPanel(triggerElement);
        
        this.modal.style.display = 'flex';
        this.searchInput.value = '';
    }
    
    renderOptions(options) {
        const savedValues = this.getSavedValues(this.currentFilter);
        const isNoFilter = savedValues.length === 0;
        
        this.list.innerHTML = options.map(opt => {
            const isChecked = isNoFilter || savedValues.includes(opt.value);
            return `
                <label class="filter-option">
                    <input type="checkbox" value="${opt.value}" ${isChecked ? 'checked' : ''}>
                    <span class="option-label">${opt.label}</span>
                    <span class="option-count">(${opt.count || 0})</span>
                </label>
            `;
        }).join('');
        
        // 绑定选项变化事件
        this.list.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.addEventListener('change', () => this.updateSelectAllState());
        });
        
        this.updateSelectAllState();
    }
    
    positionPanel(triggerElement) {
        const rect = triggerElement.getBoundingClientRect();
        const panelWidth = 280;
        
        let left = rect.left;
        let top = rect.bottom + 8;
        
        // 边界检测
        if (left + panelWidth > window.innerWidth) {
            left = rect.right - panelWidth;
        }
        
        const panelHeight = 400;
        if (top + panelHeight > window.innerHeight) {
            top = rect.top - panelHeight - 8;
        }
        
        this.panel.style.cssText = `
            position: fixed;
            left: ${left}px;
            top: ${top}px;
            margin: 0;
        `;
    }
    
    filterOptions() {
        const search = this.searchInput.value.toLowerCase();
        const options = this.filterOptions[this.currentFilter] || [];
        const filtered = options.filter(opt => opt.label.toLowerCase().includes(search));
        this.renderOptions(filtered);
    }
    
    toggleSelectAll() {
        const checkboxes = this.list.querySelectorAll('input[type="checkbox"]');
        const shouldSelect = this.selectAllCheckbox.checked;
        checkboxes.forEach(cb => cb.checked = shouldSelect);
    }
    
    invertSelection() {
        const checkboxes = this.list.querySelectorAll('input[type="checkbox"]');
        checkboxes.forEach(cb => cb.checked = !cb.checked);
        this.updateSelectAllState();
    }
    
    updateSelectAllState() {
        const checkboxes = this.list.querySelectorAll('input[type="checkbox"]');
        const checkedCount = this.list.querySelectorAll('input[type="checkbox"]:checked').length;
        
        if (checkedCount === 0) {
            this.selectAllCheckbox.checked = false;
            this.selectAllCheckbox.indeterminate = false;
        } else if (checkedCount === checkboxes.length) {
            this.selectAllCheckbox.checked = true;
            this.selectAllCheckbox.indeterminate = false;
        } else {
            this.selectAllCheckbox.checked = false;
            this.selectAllCheckbox.indeterminate = true;
        }
    }
    
    confirm() {
        const checkboxes = this.list.querySelectorAll('input[type="checkbox"]:checked');
        const selectedValues = Array.from(checkboxes).map(cb => cb.value);
        
        const allOptions = this.filterOptions[this.currentFilter] || [];
        const allValues = allOptions.map(opt => opt.value);
        
        const isAllSelected = selectedValues.length === allValues.length && 
                              allValues.every(v => selectedValues.includes(v));
        
        if (selectedValues.length === 0 || isAllSelected) {
            this.saveValues(this.currentFilter, []);
            this.updateIconState(this.currentFilter, false);
        } else {
            this.saveValues(this.currentFilter, selectedValues);
            this.updateIconState(this.currentFilter, true);
        }
        
        this.close();
        this.onChange(this.getAllSavedValues());
    }
    
    close() {
        this.modal.style.display = 'none';
        this.currentFilter = null;
    }
    
    saveValues(filterType, values) {
        const key = `${this.storageKey}_${filterType}`;
        if (values.length === 0) {
            localStorage.removeItem(key);
        } else {
            localStorage.setItem(key, JSON.stringify(values));
        }
    }
    
    getSavedValues(filterType) {
        const key = `${this.storageKey}_${filterType}`;
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : [];
    }
    
    getAllSavedValues() {
        const values = {};
        this.columns.forEach(col => {
            values[col.key] = this.getSavedValues(col.key);
        });
        return values;
    }
    
    updateIconState(filterType, isActive) {
        const icon = this.container.querySelector(`[data-column="${filterType}"].filter-icon`);
        if (icon) {
            icon.style.color = isActive ? '#38bdf8' : '#64748b';
        }
    }
    
    restoreState() {
        this.columns.forEach(col => {
            const values = this.getSavedValues(col.key);
            this.updateIconState(col.key, values.length > 0);
        });
    }
    
    clear() {
        this.columns.forEach(col => {
            this.saveValues(col.key, []);
            this.updateIconState(col.key, false);
        });
        this.onChange({});
    }
    
    destroy() {
        this.container.innerHTML = '';
    }
}

// 兼容模块导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ExcelFilter;
}
