/**
 * 产能规划系统 - 图表组件
 * 基于 ECharts 封装，统一样式和交互
 */

const Charts = {
  // 图表实例缓存
  instances: new Map(),

  // 默认主题配置（深色主题）
  theme: {
    backgroundColor: 'transparent',
    textStyle: {
      color: '#8b9dc3'
    },
    title: {
      textStyle: {
        color: '#ffffff',
        fontSize: 14,
        fontWeight: 'normal'
      },
      left: 'center'
    },
    legend: {
      textStyle: {
        color: '#8b9dc3'
      },
      bottom: 0,
      itemGap: 20
    },
    tooltip: {
      backgroundColor: 'rgba(17, 24, 39, 0.95)',
      borderColor: '#1e3a5f',
      borderWidth: 1,
      textStyle: {
        color: '#ffffff'
      },
      padding: 12,
      borderRadius: 8
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      top: '15%',
      containLabel: true
    },
    xAxis: {
      axisLine: {
        lineStyle: {
          color: '#1e3a5f'
        }
      },
      axisLabel: {
        color: '#8b9dc3'
      },
      splitLine: {
        show: false
      }
    },
    yAxis: {
      axisLine: {
        show: false
      },
      axisLabel: {
        color: '#8b9dc3'
      },
      splitLine: {
        lineStyle: {
          color: '#1e3a5f',
          type: 'dashed'
        }
      }
    }
  },

  // 配色方案
  colors: {
    blue: '#5470c6',
    green: '#91cc75',
    yellow: '#fac858',
    red: '#ee6666',
    cyan: '#73c0de',
    purple: '#9a60b4',
    orange: '#ff9800',
    pink: '#ff6b6b'
  },

  /**
   * 初始化图表
   * @param {string|HTMLElement} container - 容器
   * @param {Object} options - ECharts 配置
   * @returns {Object} ECharts 实例
   */
  init(container, options = {}) {
    const dom = typeof container === 'string' 
      ? document.getElementById(container) 
      : container;
    
    if (!dom) {
      console.error('Chart container not found:', container);
      return null;
    }

    // 销毁已存在的实例
    const existingId = dom.getAttribute('data-chart-instance');
    if (existingId) {
      this.dispose(existingId);
    }

    // 创建新实例
    const chart = echarts.init(dom, null, { renderer: 'canvas' });
    const id = Utils.generateId();
    
    dom.setAttribute('data-chart-instance', id);
    this.instances.set(id, chart);

    // 应用默认主题
    const themedOptions = this.mergeTheme(options);
    chart.setOption(themedOptions);

    return chart;
  },

  /**
   * 合并主题配置
   * @param {Object} options - 用户配置
   * @returns {Object} 合并后的配置
   */
  mergeTheme(options) {
    return Utils.deepMerge({ ...this.theme }, options);
  },

  /**
   * 获取图表类型列表
   * @returns {Array} 图表类型数组
   */
  getChartTypes() {
    return [
      { id: 'huizhou-mechanical', name: '惠州-机装', icon: '🔧' },
      { id: 'huizhou-electrical', name: '惠州-电装', icon: '⚡' },
      { id: 'huizhou-debug', name: '惠州-调试', icon: '🔍' },
      { id: 'liyang-mechanical', name: '溧阳-机装', icon: '🔧' },
      { id: 'liyang-electrical', name: '溧阳-电装', icon: '⚡' },
      { id: 'liyang-debug', name: '溧阳-调试', icon: '🔍' },
      { id: 'capacity-trend', name: '产能趋势', icon: '📈' },
      { id: 'manpower-load', name: '人力负荷', icon: '👥' },
      { id: 'stage-distribution', name: '阶段分布', icon: '📊' }
    ];
  },

  /**
   * 渲染 Dashboard 图表
   * @param {string} chartType - 图表类型
   * @param {HTMLElement} container - 容器
   * @param {Object} data - 图表数据
   */
  renderDashboardChart(chartType, container, data) {
    if (!container) return;

    const baseName = chartType.includes('huizhou') ? '惠州' : '溧阳';
    const stageName = chartType.includes('mechanical') ? '机装' 
      : chartType.includes('electrical') ? '电装' 
      : chartType.includes('debug') ? '调试' 
      : '';

    const option = {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(17, 24, 39, 0.95)',
        borderColor: '#1e3a5f',
        textStyle: { color: '#fff' },
        axisPointer: {
          type: 'cross',
          crossStyle: { color: '#1e3a5f' }
        }
      },
      legend: {
        data: ['在制', '流出', '负荷'],
        textStyle: { color: '#8b9dc3' },
        bottom: 0,
        itemGap: 15
      },
      grid: {
        left: '3%',
        right: '3%',
        bottom: '15%',
        top: '10%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: data.xAxisData || ['1月', '2月', '3月', '4月', '5月', '6月'],
        axisLine: { lineStyle: { color: '#1e3a5f' } },
        axisLabel: { color: '#8b9dc3' }
      },
      yAxis: [
        {
          type: 'value',
          name: '数量',
          nameTextStyle: { color: '#8b9dc3' },
          axisLine: { show: false },
          axisLabel: { color: '#8b9dc3' },
          splitLine: { lineStyle: { color: '#1e3a5f', type: 'dashed' } }
        },
        {
          type: 'value',
          name: '负荷%',
          nameTextStyle: { color: '#8b9dc3' },
          axisLine: { show: false },
          axisLabel: { color: '#8b9dc3', formatter: '{value}%' },
          splitLine: { show: false },
          min: 0,
          max: 120
        }
      ],
      series: [
        {
          name: '在制',
          type: 'bar',
          data: data.stockData || [],
          itemStyle: { 
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#00d4ff' },
              { offset: 1, color: '#0099cc' }
            ]),
            borderRadius: [4, 4, 0, 0]
          },
          barWidth: '30%'
        },
        {
          name: '流出',
          type: 'bar',
          data: data.outflowData || [],
          itemStyle: { 
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#00ff88' },
              { offset: 1, color: '#00cc66' }
            ]),
            borderRadius: [4, 4, 0, 0]
          },
          barWidth: '30%'
        },
        {
          name: '负荷',
          type: 'line',
          yAxisIndex: 1,
          data: data.loadData || [],
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: { color: '#fac858', width: 2 },
          itemStyle: { color: '#fac858' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(250, 200, 88, 0.3)' },
              { offset: 1, color: 'rgba(250, 200, 88, 0)' }
            ])
          }
        }
      ]
    };

    this.init(container, option);
  },

  /**
   * 渲染饼图
   * @param {string|HTMLElement} container - 容器
   * @param {Array} data - 数据数组 {name, value}
   * @param {Object} options - 额外配置
   */
  renderPieChart(container, data, options = {}) {
    const option = {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(17, 24, 39, 0.95)',
        borderColor: '#1e3a5f',
        textStyle: { color: '#fff' },
        formatter: '{b}: {c} ({d}%)'
      },
      legend: {
        orient: 'vertical',
        right: '5%',
        top: 'center',
        textStyle: { color: '#8b9dc3' }
      },
      series: [
        {
          type: 'pie',
          radius: ['40%', '70%'],
          center: ['40%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 6,
            borderColor: '#111827',
            borderWidth: 2
          },
          label: {
            show: false
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 14,
              fontWeight: 'bold',
              color: '#fff'
            }
          },
          labelLine: {
            show: false
          },
          data: data
        }
      ]
    };

    return this.init(container, { ...option, ...options });
  },

  /**
   * 渲染折线图
   * @param {string|HTMLElement} container - 容器
   * @param {Object} data - 数据对象 {xAxis, series}
   * @param {Object} options - 额外配置
   */
  renderLineChart(container, data, options = {}) {
    const option = {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(17, 24, 39, 0.95)',
        borderColor: '#1e3a5f',
        textStyle: { color: '#fff' }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '10%',
        top: '10%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: data.xAxis || [],
        axisLine: { lineStyle: { color: '#1e3a5f' } },
        axisLabel: { color: '#8b9dc3' }
      },
      yAxis: {
        type: 'value',
        axisLine: { show: false },
        axisLabel: { color: '#8b9dc3' },
        splitLine: { lineStyle: { color: '#1e3a5f', type: 'dashed' } }
      },
      series: data.series || []
    };

    return this.init(container, { ...option, ...options });
  },

  /**
   * 渲染柱状图
   * @param {string|HTMLElement} container - 容器
   * @param {Object} data - 数据对象 {xAxis, series}
   * @param {Object} options - 额外配置
   */
  renderBarChart(container, data, options = {}) {
    const option = {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(17, 24, 39, 0.95)',
        borderColor: '#1e3a5f',
        textStyle: { color: '#fff' },
        axisPointer: { type: 'shadow' }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '10%',
        top: '10%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: data.xAxis || [],
        axisLine: { lineStyle: { color: '#1e3a5f' } },
        axisLabel: { color: '#8b9dc3' }
      },
      yAxis: {
        type: 'value',
        axisLine: { show: false },
        axisLabel: { color: '#8b9dc3' },
        splitLine: { lineStyle: { color: '#1e3a5f', type: 'dashed' } }
      },
      series: data.series || []
    };

    return this.init(container, { ...option, ...options });
  },

  /**
   * 销毁图表实例
   * @param {string} id - 图表 ID
   */
  dispose(id) {
    const chart = this.instances.get(id);
    if (chart) {
      chart.dispose();
      this.instances.delete(id);
    }
  },

  /**
   * 销毁所有图表
   */
  disposeAll() {
    this.instances.forEach(chart => chart.dispose());
    this.instances.clear();
  },

  /**
   * 获取图表实例
   * @param {string} id - 图表 ID
   * @returns {Object|null} ECharts 实例
   */
  getInstance(id) {
    return this.instances.get(id) || null;
  },

  /**
   * 调整图表大小
   * @param {string} id - 图表 ID
   */
  resize(id) {
    const chart = this.instances.get(id);
    if (chart) {
      chart.resize();
    }
  },

  /**
   * 调整所有图表大小
   */
  resizeAll() {
    this.instances.forEach(chart => chart.resize());
  }
};

// 全局暴露
window.Charts = Charts;
