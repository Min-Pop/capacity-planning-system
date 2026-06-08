/**
 * 产能规划系统 - GridStack 管理器
 * 处理看板拖拽布局
 */

const GridManager = {
  LOCAL_LAYOUT_KEY: 'dashboard_layout_v1',
  // GridStack 实例
  grid: null,
  
  // 编辑模式状态
  isEditMode: false,
  
  // 布局变更回调
  onLayoutChange: null,
  
  // 图表删除回调
  onChartRemove: null,

  // 当前拖拽元素
  draggingEl: null,

  // 默认布局配置
  defaultLayout: [
    { id: 'huizhou-mechanical', x: 0, y: 0, w: 6, h: 4 },
    { id: 'huizhou-electrical', x: 6, y: 0, w: 6, h: 4 },
    { id: 'huizhou-debug', x: 0, y: 4, w: 6, h: 4 },
    { id: 'liyang-mechanical', x: 6, y: 4, w: 6, h: 4 },
    { id: 'liyang-electrical', x: 0, y: 8, w: 6, h: 4 },
    { id: 'liyang-debug', x: 6, y: 8, w: 6, h: 4 }
  ],

  /**
   * 初始化 GridStack
   * @param {string|HTMLElement} container - 容器
   * @param {Object} options - 配置选项
   */
  init(container, options = {}) {
    const gridEl = typeof container === 'string'
      ? document.querySelector(container)
      : container;

    if (!gridEl) {
      console.error('Grid container not found:', container);
      return null;
    }

    // 保存回调
    this.onLayoutChange = options.onLayoutChange || null;
    this.onChartRemove = options.onChartRemove || null;

    // 初始化 GridStack
    this.grid = GridStack.init({
      cellHeight: 60,
      minRow: 1,
      margin: 12,
      animate: true,
      draggable: {
        handle: '.chart-header'
      },
      resizable: {
        handles: 'se, sw, ne, nw'
      },
      ...options.gridOptions
    }, gridEl);

    // 绑定事件
    this.bindEvents();

    return this.grid;
  },

  /**
   * 绑定 GridStack 事件
   */
  bindEvents() {
    if (!this.grid) return;

    // 布局变化事件
    this.grid.on('change', (event, items) => {
      if (this.onLayoutChange) {
        const layout = this.getLayout();
        this.onLayoutChange(layout);
      }
    });

    // 拖拽开始
    this.grid.on('dragstart', (event, el) => {
      el.classList.add('dragging');
      this.draggingEl = el;
      this.showDeleteZone();
    });

    // 拖拽停止
    this.grid.on('dragstop', (event, el) => {
      el.classList.remove('dragging');

      // GridStack 使用内部拖拽，不稳定触发原生 drop，改为拖拽结束后命中删除区判定
      if (this.isOverDeleteZone(el)) {
        const chartId = el.getAttribute('data-chart-id');
        const chartType = el.getAttribute('data-chart-type');

        Utils.confirm('确定要删除此图表吗？', '删除图表').then(confirmed => {
          if (confirmed) {
            this.removeChart(el);
            if (this.onChartRemove) {
              this.onChartRemove({ chartId, chartType, el });
            }
            Utils.showToast('图表已删除', 'success');
          }
        });
      }

      this.draggingEl = null;
      this.hideDeleteZone();
    });

    // 调整大小停止
    this.grid.on('resizestop', (event, el) => {
      // 触发图表重绘 - 使用更可靠的方式
      const container = el.querySelector('.chart-container');
      if (container) {
        const chartInstanceId = container.getAttribute('data-chart-instance');
        if (chartInstanceId) {
          const chart = Charts.instances.get(chartInstanceId);
          if (chart) {
            setTimeout(() => {
              chart.resize();
              console.log('Chart resized:', chartInstanceId);
            }, 100);
          }
        }
      }
      
      // 同时尝试通过 chartId 获取
      const chartId = el.getAttribute('data-chart-id');
      if (chartId) {
        const chart = Charts.instances.get(chartId);
        if (chart) {
          setTimeout(() => chart.resize(), 100);
        }
      }
    });

    // 删除区拖拽事件
    this.initDeleteZone();
  },

  /**
   * 初始化删除区
   */
  initDeleteZone() {
    const deleteZone = document.getElementById('delete-zone');
    if (!deleteZone) return;

    // 拖拽进入
    deleteZone.addEventListener('dragenter', (e) => {
      e.preventDefault();
      deleteZone.classList.add('drag-over');
    });

    // 拖拽悬停
    deleteZone.addEventListener('dragover', (e) => {
      e.preventDefault();
    });

    // 拖拽离开
    deleteZone.addEventListener('dragleave', (e) => {
      e.preventDefault();
      deleteZone.classList.remove('drag-over');
    });

    // 放置
    deleteZone.addEventListener('drop', (e) => {
      e.preventDefault();
      deleteZone.classList.remove('drag-over');
      
      const draggedEl = document.querySelector('.grid-stack-item.dragging');
      if (draggedEl) {
        const chartId = draggedEl.getAttribute('data-chart-id');
        const chartType = draggedEl.getAttribute('data-chart-type');
        
        // 确认删除
        Utils.confirm('确定要删除此图表吗？', '删除图表').then(confirmed => {
          if (confirmed) {
            this.removeChart(draggedEl);
            if (this.onChartRemove) {
              this.onChartRemove({ chartId, chartType, el: draggedEl });
            }
          }
        });
      }
    });
  },

  /**
   * 判断图表元素是否覆盖到删除区
   * @param {HTMLElement} el - 图表元素
   * @returns {boolean}
   */
  isOverDeleteZone(el) {
    const deleteZone = document.getElementById('delete-zone');
    if (!deleteZone || !el) return false;

    const a = el.getBoundingClientRect();
    const b = deleteZone.getBoundingClientRect();

    const overlapX = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
    const overlapY = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    const overlapArea = overlapX * overlapY;

    // 只要有明显重叠就触发删除
    return overlapArea > 200;
  },

  /**
   * 显示删除区
   */
  showDeleteZone() {
    const deleteZone = document.getElementById('delete-zone');
    if (deleteZone) {
      deleteZone.classList.add('active');
    }
  },

  /**
   * 隐藏删除区
   */
  hideDeleteZone() {
    const deleteZone = document.getElementById('delete-zone');
    if (deleteZone) {
      deleteZone.classList.remove('active', 'drag-over');
    }
  },

  /**
   * 添加图表到布局
   * @param {string} chartType - 图表类型
   * @param {Object} layout - 布局配置
   * @param {string} content - 图表 HTML 内容
   * @returns {HTMLElement} 添加的元素
   */
  addChart(chartType, layout = {}, content = '') {
    if (!this.grid) return null;

    const defaultConfig = this.defaultLayout.find(l => l.id === chartType) || {
      x: 0, y: 0, w: 6, h: 4
    };

    const config = { ...defaultConfig, ...layout };
    const chartId = Utils.generateId();

    const chartTypeMeta = Charts.getChartTypes().find(t => t.id === chartType);
    const chartTypeName = chartTypeMeta ? chartTypeMeta.name : (chartType || '未命名图表');

    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <div class="grid-stack-item" data-chart-id="${chartId}" data-chart-type="${chartType}" gs-x="${config.x}" gs-y="${config.y}" gs-w="${config.w}" gs-h="${config.h}">
        <div class="grid-stack-item-content">
          <div class="chart-card">
            <div class="chart-header">
              <span class="chart-title">${chartTypeName}</span>
              <div class="chart-actions">
                <button class="chart-action-btn" data-action="refresh" title="刷新">
                  <span>🔄</span>
                </button>
                <button class="chart-action-btn delete" data-action="remove" title="删除">
                  <span>🗑️</span>
                </button>
              </div>
            </div>
            <div class="chart-body">
              <div class="chart-container" id="chart-${chartId}"></div>
            </div>
          </div>
        </div>
      </div>
    `;

    const widgetEl = wrapper.firstElementChild;
    const addedEl = this.grid.addWidget(widgetEl);
    const el = addedEl || this.grid.getGridItems().find(item => item.getAttribute('data-chart-id') === chartId);

    if (!el) {
      console.error('Failed to add chart widget:', chartType);
      return null;
    }

    // 绑定操作按钮事件
    this.bindChartActions(el);

    return el;
  },

  /**
   * 绑定图表操作按钮事件
   * @param {HTMLElement} el - 图表元素
   */
  bindChartActions(el) {
    if (!el) return;
    
    // 防止重复绑定
    if (el.hasAttribute('data-actions-bound')) return;
    el.setAttribute('data-actions-bound', 'true');

    const chartId = el.getAttribute('data-chart-id');
    
    // 刷新按钮
    const refreshBtn = el.querySelector('[data-action="refresh"]');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const event = new CustomEvent('chart:refresh', {
          detail: { chartId, el }
        });
        document.dispatchEvent(event);
      });
    }

    // 删除按钮
    const removeBtn = el.querySelector('[data-action="remove"]');
    if (removeBtn) {
      removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        Utils.confirm('确定要删除此图表吗？', '删除图表').then(confirmed => {
          if (confirmed) {
            this.removeChart(el);
          }
        });
      });
    }
  },

  /**
   * 移除图表
   * @param {HTMLElement} el - 图表元素
   */
  removeChart(el) {
    if (!this.grid || !el) return;

    const chartId = el.getAttribute('data-chart-id');
    const chartType = el.getAttribute('data-chart-type');
    
    // 销毁图表实例
    if (chartId) {
      Charts.dispose(chartId);
    }

    // 从 GridStack 移除
    this.grid.removeWidget(el);
    
    // 触发回调
    if (this.onChartRemove) {
      this.onChartRemove({ chartId, chartType, el });
    }
    
    Utils.showToast('图表已删除', 'success');
  },

  /**
   * 切换编辑模式
   * @returns {boolean} 当前编辑模式状态
   */
  toggleEditMode() {
    this.isEditMode = !this.isEditMode;
    
    if (this.grid) {
      // 启用/禁用拖拽和调整大小
      this.grid.setStatic(!this.isEditMode);
      
      // 添加/移除编辑模式样式
      const items = this.grid.getGridItems();
      items.forEach(item => {
        item.classList.toggle('edit-mode', this.isEditMode);
      });
    }

    // 显示/隐藏操作按钮
    const actions = document.querySelectorAll('.chart-actions');
    actions.forEach(action => {
      action.style.opacity = this.isEditMode ? '1' : '';
    });

    return this.isEditMode;
  },

  /**
   * 启用编辑模式
   */
  enableEditMode() {
    if (!this.isEditMode) {
      this.toggleEditMode();
    }
  },

  /**
   * 禁用编辑模式
   */
  disableEditMode() {
    if (this.isEditMode) {
      this.toggleEditMode();
    }
  },

  /**
   * 获取当前布局
   * @returns {Array} 布局配置数组
   */
  getLayout() {
    if (!this.grid) return [];

    return this.grid.getGridItems().map(item => {
      const node = item.gridstackNode || {};
      return {
        id: item.getAttribute('data-chart-type'),
        chartId: item.getAttribute('data-chart-id'),
        x: node.x ?? 0,
        y: node.y ?? 0,
        w: node.w ?? 6,
        h: node.h ?? 4
      };
    }).filter(item => !!item.id);
  },

  /**
   * 加载布局
   * @param {Array} layout - 布局配置数组
   */
  loadLayout(layout) {
    if (!this.grid) return;

    // 清空现有布局
    this.grid.removeAll();

    // 按顺序添加 widget
    layout.forEach(item => {
      this.addChart(item.id, {
        x: item.x,
        y: item.y,
        w: item.w,
        h: item.h
      });
    });
  },

  /**
   * 序列化布局
   * @returns {string} JSON 字符串
   */
  serializeLayout() {
    return JSON.stringify(this.getLayout());
  },

  /**
   * 反序列化布局
   * @param {string} json - JSON 字符串
   */
  deserializeLayout(json) {
    try {
      const layout = JSON.parse(json);
      this.loadLayout(layout);
    } catch (error) {
      console.error('Failed to deserialize layout:', error);
    }
  },

  /**
   * 保存布局到服务器
   * @returns {Promise} 保存结果
   */
  async saveLayout() {
    const layout = this.getLayout();
    try {
      await API.dashboard.saveLayout({ layout });
      Utils.showToast('布局保存成功', 'success');
      localStorage.setItem(this.LOCAL_LAYOUT_KEY, JSON.stringify(layout));
      return true;
    } catch (error) {
      // 快速可用：后端接口不可用时自动降级到本地存储
      try {
        localStorage.setItem(this.LOCAL_LAYOUT_KEY, JSON.stringify(layout));
        Utils.showToast('已保存到本地（离线模式）', 'info');
        return true;
      } catch (storageError) {
        Utils.showToast('布局保存失败: ' + error.message, 'error');
        return false;
      }
    }
  },

  /**
   * 从服务器加载布局
   * @returns {Promise} 加载结果
   */
  async loadSavedLayout() {
    try {
      const result = await API.dashboard.getLayout();
      if (result.success && result.data?.layout && Array.isArray(result.data.layout) && result.data.layout.length > 0) {
        this.loadLayout(result.data.layout);
        return true;
      }
    } catch (error) {
      console.warn('Load layout from API failed, fallback to localStorage:', error.message);
    }

    try {
      const localLayout = localStorage.getItem(this.LOCAL_LAYOUT_KEY);
      if (localLayout) {
        const parsed = JSON.parse(localLayout);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.loadLayout(parsed);
          return true;
        }
      }
    } catch (error) {
      console.error('Failed to load local layout:', error);
    }
    return false;
  },

  /**
   * 重置为默认布局
   */
  resetToDefault() {
    this.loadLayout(this.defaultLayout);
  },

  /**
   * 获取所有图表元素
   * @returns {Array} 图表元素数组
   */
  getChartElements() {
    if (!this.grid) return [];
    return this.grid.getGridItems();
  },

  /**
   * 根据类型查找图表
   * @param {string} chartType - 图表类型
   * @returns {HTMLElement|null} 图表元素
   */
  findChartByType(chartType) {
    if (!this.grid) return null;
    
    return this.grid.getGridItems().find(item =>
      item.getAttribute('data-chart-type') === chartType
    ) || null;
  },

  /**
   * 根据 ID 查找图表
   * @param {string} chartId - 图表 ID
   * @returns {HTMLElement|null} 图表元素
   */
  findChartById(chartId) {
    if (!this.grid) return null;
    
    return this.grid.getGridItems().find(item =>
      item.getAttribute('data-chart-id') === chartId
    ) || null;
  },

  /**
   * 销毁 GridStack
   */
  destroy() {
    if (this.grid) {
      this.grid.destroy();
      this.grid = null;
    }
  },

  /**
   * 调整所有图表大小
   */
  resizeAll() {
    if (this.grid) {
      this.grid.batchUpdate();
      this.grid.commit();
    }
  }
};

// 全局暴露
window.GridManager = GridManager;
