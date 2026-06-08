/**
 * 通用数据表格组件
 * 支持动态渲染、排序、行点击等
 * 
 * 使用示例：
 * const table = new DataTable({
 *   container: '#tableContainer',
 *   columns: [
 *     { key: 'name', label: '名称', width: '150px' },
 *     { key: 'status', label: '状态', render: (val) => `<span class="badge">${val}</span>` }
 *   ],
 *   onRowClick: (rowData) => { ... }
 * });
 * table.render(data);
 */

class DataTable {
    constructor(options) {
        this.container = document.querySelector(options.container);
        this.columns = options.columns || [];
        this.onRowClick = options.onRowClick || null;
        this.emptyText = options.emptyText || '暂无数据';
        this.stickyHeader = options.stickyHeader !== false;
        
        this.data = [];
        this.sortKey = null;
        this.sortDesc = false;
        
        this.init();
    }
    
    init() {
        this.renderTable();
    }
    
    renderTable() {
        const stickyClass = this.stickyHeader ? 'sticky-header' : '';
        
        this.container.innerHTML = `
            <div class="data-table-container ${stickyClass}">
                <table class="data-table">
                    <thead>
                        <tr>
                            ${this.columns.map(col => `
                                <th style="${col.width ? `width: ${col.width};` : ''} ${col.minWidth ? `min-width: ${col.minWidth};` : ''}" 
                                    data-key="${col.key}"
                                    class="${col.sortable !== false ? 'sortable' : ''}">
                                    ${col.label}
                                    ${col.filterIcon ? `<span class="filter-icon" data-column="${col.key}">▼</span>` : ''}
                                </th>
                            `).join('')}
                        </tr>
                    </thead>
                    <tbody></tbody>
                </table>
                <div class="empty-state" style="display: none;">
                    <div class="empty-icon">📭</div>
                    <div class="empty-text">${this.emptyText}</div>
                </div>
            </div>
        `;
        
        this.tbody = this.container.querySelector('tbody');
        this.emptyState = this.container.querySelector('.empty-state');
        
        // 绑定排序事件
        this.container.querySelectorAll('th.sortable').forEach(th => {
            th.addEventListener('click', () => {
                const key = th.dataset.key;
                this.sort(key);
            });
        });
    }
    
    render(data) {
        this.data = data || [];
        
        if (this.data.length === 0) {
            this.tbody.innerHTML = '';
            this.emptyState.style.display = 'block';
            return;
        }
        
        this.emptyState.style.display = 'none';
        
        // 排序
        let displayData = [...this.data];
        if (this.sortKey) {
            displayData.sort((a, b) => {
                const aVal = a[this.sortKey];
                const bVal = b[this.sortKey];
                
                if (typeof aVal === 'string' && typeof bVal === 'string') {
                    return this.sortDesc ? bVal.localeCompare(aVal) : aVal.localeCompare(bVal);
                }
                
                if (aVal < bVal) return this.sortDesc ? 1 : -1;
                if (aVal > bVal) return this.sortDesc ? -1 : 1;
                return 0;
            });
        }
        
        this.tbody.innerHTML = displayData.map((row, index) => {
            const cells = this.columns.map(col => {
                const value = row[col.key];
                const cellContent = col.render ? col.render(value, row) : (value || '-');
                return `<td>${cellContent}</td>`;
            }).join('');
            
            return `<tr data-index="${index}">${cells}</tr>`;
        }).join('');
        
        // 绑定行点击事件
        if (this.onRowClick) {
            this.tbody.querySelectorAll('tr').forEach(tr => {
                tr.addEventListener('click', () => {
                    const index = parseInt(tr.dataset.index);
                    this.onRowClick(displayData[index]);
                });
            });
        }
        
        // 更新排序图标
        this.updateSortIcons();
    }
    
    sort(key) {
        if (this.sortKey === key) {
            this.sortDesc = !this.sortDesc;
        } else {
            this.sortKey = key;
            this.sortDesc = false;
        }
        this.render(this.data);
    }
    
    updateSortIcons() {
        this.container.querySelectorAll('th.sortable').forEach(th => {
            const key = th.dataset.key;
            let icon = '';
            if (key === this.sortKey) {
                icon = this.sortDesc ? '↓' : '↑';
            }
            // 保留筛选图标
            const filterIcon = th.querySelector('.filter-icon');
            if (filterIcon) {
                th.innerHTML = `${this.columns.find(c => c.key === key)?.label} ${icon} ${filterIcon.outerHTML}`;
            } else {
                th.innerHTML = `${this.columns.find(c => c.key === key)?.label} ${icon}`;
            }
        });
    }
    
    updateCell(rowIndex, colKey, newValue) {
        const row = this.tbody.querySelector(`tr[data-index="${rowIndex}"]`);
        if (!row) return;
        
        const colIndex = this.columns.findIndex(c => c.key === colKey);
        if (colIndex === -1) return;
        
        const cell = row.cells[colIndex];
        const col = this.columns[colIndex];
        cell.innerHTML = col.render ? col.render(newValue, this.data[rowIndex]) : (newValue || '-');
    }
    
    getSelectedRows() {
        // 返回当前选中的行（如果有选择功能）
        return this.container.querySelectorAll('tr.selected');
    }
    
    clear() {
        this.data = [];
        this.tbody.innerHTML = '';
        this.emptyState.style.display = 'block';
    }
    
    destroy() {
        this.container.innerHTML = '';
    }
}

// 兼容模块导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DataTable;
}
