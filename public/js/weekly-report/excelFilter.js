/**
 * Excel 风格筛选组件
 * 可复用的列头筛选功能
 */

class ExcelFilter {
  constructor(options = {}) {
    this.modalId = options.modalId || 'excelFilterModal';
    this.titleId = options.titleId || 'excelFilterTitle';
    this.searchId = options.searchId || 'excelFilterSearch';
    this.listId = options.listId || 'excelFilterList';
    this.selectAllId = options.selectAllId || 'excelFilterSelectAll';
    this.storagePrefix = options.storagePrefix || 'excelFilter_';
    
    this.currentColumn = null;
    this.currentTrigger = null;
    this.filterOptions = {};
    this.columnTitles = options.columnTitles || {};
    this.columnToFieldMap = options.columnToFieldMap || {};
    
    this.init();
  }
  
  init() {
    // Close modal on outside click
    const modal = document.getElementById(this.modalId);
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.close();
      });
    }
  }
  
  /**
   * 打开筛选弹窗
   * @param {string} column - 列标识
   * @param {HTMLElement} triggerElement - 触发元素（用于定位）
   * @param {Array} data - 数据数组
   * @param {Function} valueExtractor - 值提取函数 (item) => value
   */
  open(column, triggerElement, data, valueExtractor) {
    this.currentColumn = column;
    this.currentTrigger = triggerElement;
    
    const modal = document.getElementById(this.modalId);
    const title = document.getElementById(this.titleId);
    const search = document.getElementById(this.searchId);
    
    // Set title
    title.textContent = this.columnTitles[column] || '筛选';
    
    // Extract unique values with counts
    const valueCounts = {};
    data.forEach(item => {
      const value = valueExtractor ? valueExtractor(item) : item[this.columnToFieldMap[column]];
      if (value || value === 0) {
        const key = String(value);
        valueCounts[key] = (valueCounts[key] || 0) + 1;
      }
    });
    
    // Convert to options array
    const options = Object.entries(valueCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([value, count]) => ({ 
        value, 
        label: value, 
        count 
      }));
    
    this.filterOptions[column] = options;
    
    // Position modal
    this.positionModal(modal, triggerElement);
    
    // Render list
    this.renderList(options);
    
    // Reset search
    search.value = '';
    
    // Show modal
    modal.classList.add('active');
  }
  
  /**
   * 定位弹窗
   */
  positionModal(modal, triggerElement) {
    const panel = modal.querySelector('.excel-filter-panel');
    
    if (triggerElement) {
      const rect = triggerElement.getBoundingClientRect();
      const panelWidth = 320;
      
      let left = rect.left;
      let top = rect.bottom + 8;
      
      // Prevent overflow right
      if (left + panelWidth > window.innerWidth) {
        left = Math.max(10, rect.right - panelWidth);
      }
      
      // Prevent overflow bottom
      const panelHeight = 450;
      if (top + panelHeight > window.innerHeight) {
        top = Math.max(10, rect.top - panelHeight - 8);
      }
      
      panel.style.position = 'fixed';
      panel.style.left = left + 'px';
      panel.style.top = top + 'px';
      panel.style.margin = '0';
    } else {
      panel.style.position = 'relative';
      panel.style.left = 'auto';
      panel.style.top = 'auto';
      panel.style.margin = 'auto';
    }
  }
  
  /**
   * 渲染选项列表
   */
  renderList(options) {
    const list = document.getElementById(this.listId);
    const savedValues = this.getSelectedValues(this.currentColumn);
    
    // If no saved values, treat as "show all" - check all items
    const isNoFilter = savedValues.length === 0;
    
    list.innerHTML = options.map(opt => {
      const isChecked = isNoFilter || savedValues.includes(opt.value);
      return `
        <label class="excel-filter-item">
          <input type="checkbox" value="${opt.value}" ${isChecked ? 'checked' : ''} 
                 onchange="excelFilter.onItemChange()">
          <span class="label">${opt.label}</span>
          <span class="count">(${opt.count})</span>
        </label>
      `;
    }).join('');
    
    this.updateSelectAllState();
  }
  
  /**
   * 搜索过滤
   */
  filter() {
    const searchInput = document.getElementById(this.searchId);
    const searchTerm = searchInput.value.toLowerCase();
    const options = this.filterOptions[this.currentColumn] || [];
    
    const filtered = searchTerm 
      ? options.filter(opt => opt.label.toLowerCase().includes(searchTerm))
      : options;
    
    this.renderList(filtered);
  }
  
  /**
   * 单个选项变化
   */
  onItemChange() {
    this.updateSelectAllState();
  }
  
  /**
   * 更新全选复选框状态
   */
  updateSelectAllState() {
    const list = document.getElementById(this.listId);
    const allCheckbox = document.getElementById(this.selectAllId);
    const checkboxes = list.querySelectorAll('input[type="checkbox"]');
    const checkedCount = list.querySelectorAll('input[type="checkbox"]:checked').length;
    
    if (checkboxes.length === 0) {
      allCheckbox.checked = false;
      allCheckbox.indeterminate = false;
      return;
    }
    
    if (checkedCount === 0) {
      allCheckbox.checked = false;
      allCheckbox.indeterminate = false;
    } else if (checkedCount === checkboxes.length) {
      allCheckbox.checked = true;
      allCheckbox.indeterminate = false;
    } else {
      allCheckbox.checked = false;
      allCheckbox.indeterminate = true;
    }
  }
  
  /**
   * 切换全选（点击全选复选框时）
   * 注意：使用 onchange，但要手动控制全选复选框状态
   */
  toggleSelectAll() {
    const list = document.getElementById(this.listId);
    const allCheckbox = document.getElementById(this.selectAllId);
    const checkboxes = list.querySelectorAll('input[type="checkbox"]');
    const checkedCount = list.querySelectorAll('input[type="checkbox"]:checked').length;
    
    // 如果当前是全选状态，则取消全选；否则全选
    const shouldSelectAll = checkedCount !== checkboxes.length;
    
    checkboxes.forEach(cb => { cb.checked = shouldSelectAll; });
    
    // 关键：手动设置全选复选框状态，覆盖默认行为
    allCheckbox.checked = shouldSelectAll;
    allCheckbox.indeterminate = false;
  }
  
  /**
   * 反选
   */
  invertSelection() {
    const list = document.getElementById(this.listId);
    const checkboxes = list.querySelectorAll('input[type="checkbox"]');
    
    checkboxes.forEach(cb => { cb.checked = !cb.checked; });
    this.updateSelectAllState();
  }
  
  /**
   * 确认筛选
   */
  confirm() {
    const list = document.getElementById(this.listId);
    const selectedValues = Array.from(
      list.querySelectorAll('input[type="checkbox"]:checked')
    ).map(cb => cb.value);
    
    const allOptions = this.filterOptions[this.currentColumn] || [];
    const allValues = allOptions.map(opt => opt.value);
    
    // If all selected or none selected, treat as no filter
    const isAllSelected = selectedValues.length === allValues.length;
    const isNoneSelected = selectedValues.length === 0;
    
    if (isAllSelected || isNoneSelected) {
      this.saveSelectedValues(this.currentColumn, []);
    } else {
      this.saveSelectedValues(this.currentColumn, selectedValues);
    }
    
    this.close();
    
    // Trigger callback
    if (this.onFilterChange) {
      this.onFilterChange(this.currentColumn, this.getSelectedValues(this.currentColumn));
    }
  }
  
  /**
   * 关闭弹窗
   */
  close() {
    const modal = document.getElementById(this.modalId);
    modal.classList.remove('active');
    this.currentColumn = null;
    this.currentTrigger = null;
  }
  
  /**
   * 获取选中的值
   */
  getSelectedValues(column) {
    const saved = localStorage.getItem(this.storagePrefix + column);
    return saved ? JSON.parse(saved) : [];
  }
  
  /**
   * 保存选中的值
   */
  saveSelectedValues(column, values) {
    const key = this.storagePrefix + column;
    if (values.length === 0) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(values));
    }
  }
  
  /**
   * 清除所有筛选
   */
  clearAll() {
    Object.keys(this.columnToFieldMap).forEach(column => {
      this.saveSelectedValues(column, []);
    });
  }
  
  /**
   * 获取所有激活的筛选
   */
  getAllActiveFilters() {
    const activeFilters = {};
    Object.keys(this.columnToFieldMap).forEach(column => {
      const values = this.getSelectedValues(column);
      if (values.length > 0) {
        activeFilters[column] = values;
      }
    });
    return activeFilters;
  }
  
  /**
   * 更新筛选按钮状态
   */
  updateFilterButtonStates() {
    Object.keys(this.columnToFieldMap).forEach(column => {
      const values = this.getSelectedValues(column);
      const icon = document.querySelector(`.filter-icon[data-column="${column}"]`);
      if (icon) {
        icon.classList.toggle('active', values.length > 0);
        icon.style.color = values.length > 0 ? '#38bdf8' : '#64748b';
      }
    });
  }
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ExcelFilter;
}
