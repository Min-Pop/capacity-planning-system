/**
 * MixedChart - 混合图表（柱状图 + 折线图）
 * 
 * 适用场景：人力需求对比、趋势分析、多维度比较
 * 典型案例：需求人力（柱状）vs 现有人力（折线）
 */

class MixedChart extends BaseChart {
  /**
   * 初始化配置
   */
  _initConfig(config) {
    return {
      ...super._initConfig(config),
      
      // 双轴配置
      dualAxis: config.dualAxis !== false,  // 是否启用双Y轴
      
      // X轴配置
      xAxis: {
        type: config.xAxisType || 'category',
        name: config.xAxisName || '',
        rotate: config.xAxisRotate || 0,
        ...config.xAxis
      },
      
      // Y轴配置
      yAxis: {
        left: {
          name: config.leftAxisName || '数量',
          min: config.leftAxisMin ?? 0,
          ...config.yAxis?.left
        },
        right: {
          name: config.rightAxisName || '数量',
          min: config.rightAxisMin ?? 0,
          ...config.yAxis?.right
        }
      },
      
      // 系列配置（哪些用柱状，哪些用折线）
      seriesTypes: config.seriesTypes || {},  // { '需求人力': 'bar', '现有人力': 'line' }
      
      // 柱状图配置
      bar: {
        width: config.barWidth || '60%',
        stack: config.barStack || null,  // 堆叠模式
        ...config.bar
      },
      
      // 折线图配置
      line: {
        smooth: config.lineSmooth !== false,
        symbol: config.lineSymbol || 'circle',
        symbolSize: config.lineSymbolSize || 8,
        areaStyle: config.lineAreaStyle || null,
        ...config.line
      },
      
      // 标记线/标记点
      markLine: config.markLine || null,
      markPoint: config.markPoint || null
    };
  }
  
  /**
   * 构建 ECharts 配置
   */
  _buildOption(data) {
    const { categories, series } = this._transformData(data);
    
    // 构建系列配置
    const seriesConfigs = series.map((s, index) => {
      const type = this._getSeriesType(s.name);
      const isLine = type === 'line';
      const yAxisIndex = isLine && this.config.dualAxis ? 1 : 0;
      
      const config = {
        name: s.name,
        type: type,
        yAxisIndex: yAxisIndex,
        data: s.data,
        
        // 标签
        label: {
          show: true,
          position: isLine ? 'top' : 'inside',
          formatter: '{c}',
          color: isLine ? '#fff' : 'inherit',
          fontSize: 11
        },
        
        // 样式
        itemStyle: {
          borderRadius: isLine ? 0 : [4, 4, 0, 0]
        },
        
        // 折线特有
        ...(isLine ? {
          smooth: this.config.line.smooth,
          symbol: this.config.line.symbol,
          symbolSize: this.config.line.symbolSize,
          lineStyle: {
            width: 3,
            shadowColor: 'rgba(0,0,0,0.3)',
            shadowBlur: 10,
            shadowOffsetY: 5
          },
          areaStyle: this.config.line.areaStyle ? {
            opacity: 0.1,
            ...this.config.line.areaStyle
          } : undefined
        } : {
          // 柱状特有
          barWidth: this.config.bar.width,
          stack: this.config.bar.stack,
          itemStyle: {
            borderRadius: [4, 4, 0, 0]
          }
        }),
        
        // 标记线（如平均线、警戒线）
        markLine: this.config.markLine ? {
          data: this.config.markLine.data || [],
          lineStyle: { type: 'dashed' },
          label: { formatter: '{b}: {c}' }
        } : undefined,
        
        // 动画
        animationDelay: (idx) => idx * 50
      };
      
      return config;
    });
    
    return {
      title: this.config.title ? {
        text: this.config.title,
        subtext: this.config.subtitle,
        left: 'center',
        textStyle: { color: '#f1f5f9', fontSize: 16 },
        subtextStyle: { color: '#64748b' }
      } : undefined,
      
      tooltip: this.config.showTooltip ? {
        trigger: 'axis',
        axisPointer: {
          type: 'cross',
          crossStyle: { color: '#999' }
        },
        backgroundColor: 'rgba(30, 41, 59, 0.9)',
        borderColor: 'rgba(148, 163, 184, 0.2)',
        textStyle: { color: '#f1f5f9' }
      } : undefined,
      
      legend: this.config.showLegend ? {
        data: series.map(s => s.name),
        top: this.config.title ? 40 : 10,
        textStyle: { color: '#94a3b8' }
      } : undefined,
      
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: this.config.title ? 80 : 50,
        containLabel: true
      },
      
      xAxis: {
        type: this.config.xAxis.type,
        name: this.config.xAxis.name,
        data: categories,
        axisPointer: { type: 'shadow' },
        axisLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.2)' } },
        axisLabel: { 
          color: '#94a3b8',
          rotate: this.config.xAxis.rotate
        },
        axisTick: { alignWithLabel: true }
      },
      
      yAxis: [
        // 左Y轴（柱状图）
        {
          type: 'value',
          name: this.config.yAxis.left.name,
          min: this.config.yAxis.left.min,
          position: 'left',
          axisLine: { 
            show: true,
            lineStyle: { color: 'rgba(148, 163, 184, 0.2)' } 
          },
          axisLabel: { color: '#94a3b8' },
          splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.1)' } },
          nameTextStyle: { color: '#94a3b8' }
        },
        // 右Y轴（折线图）
        ...(this.config.dualAxis ? [{
          type: 'value',
          name: this.config.yAxis.right.name,
          min: this.config.yAxis.right.min,
          position: 'right',
          axisLine: { 
            show: true,
            lineStyle: { color: 'rgba(148, 163, 184, 0.2)' } 
          },
          axisLabel: { color: '#94a3b8' },
          splitLine: { show: false },
          nameTextStyle: { color: '#94a3b8' }
        }] : [])
      ],
      
      series: seriesConfigs,
      
      // 颜色（暗色主题）
      color: this.config.colors || [
        '#38bdf8',  // 蓝
        '#f59e0b',  // 橙
        '#10b981',  // 绿
        '#ec4899',  // 粉
        '#8b5cf6',  // 紫
        '#f43f5e',  // 红
        '#06b6d4',  // 青
        '#84cc16'   // 黄绿
      ]
    };
  }
  
  /**
   * 数据转换
   * @private
   */
  _transformData(data) {
    // 格式1: { categories: [], series: [{ name: '', data: [] }] }
    if (data.categories && data.series) {
      return {
        categories: data.categories,
        series: data.series
      };
    }
    
    // 格式2: [{ dimension: '机装', '需求人力': 10, '现有人力': 8 }]
    if (Array.isArray(data) && data.length > 0) {
      const first = data[0];
      const dimensionKey = this.config.dimension || 'dimension';
      
      // 提取维度（X轴）
      const categories = data.map(item => item[dimensionKey]);
      
      // 提取指标（系列）
      const metricKeys = this.config.metrics || 
        Object.keys(first).filter(k => k !== dimensionKey);
      
      const series = metricKeys.map(key => ({
        name: key,
        data: data.map(item => item[key] || 0)
      }));
      
      return { categories, series };
    }
    
    return { categories: [], series: [] };
  }
  
  /**
   * 获取系列类型
   * @private
   */
  _getSeriesType(seriesName) {
    // 优先使用配置中指定的类型
    if (this.config.seriesTypes[seriesName]) {
      return this.config.seriesTypes[seriesName];
    }
    
    // 默认规则：包含"需求"的用柱状，其他的用折线
    if (seriesName.includes('需求')) return 'bar';
    if (seriesName.includes('现有')) return 'line';
    
    // 默认交替分配
    return 'bar';
  }
  
  /**
   * 添加标记线（如警戒线）
   * @param {string} seriesName - 系列名称
   * @param {number} value - 阈值
   * @param {string} label - 标签
   */
  addMarkLine(seriesName, value, label = '警戒线') {
    if (!this._echartsInstance) return;
    
    this._echartsInstance.setOption({
      series: [{
        name: seriesName,
        markLine: {
          data: [{ yAxis: value, name: label }],
          lineStyle: { color: '#ef4444', type: 'dashed' }
        }
      }]
    });
  }
  
  /**
   * 高亮指定数据点
   * @param {number} seriesIndex - 系列索引
   * @param {number} dataIndex - 数据索引
   */
  highlightPoint(seriesIndex, dataIndex) {
    if (!this._echartsInstance) return;
    this._echartsInstance.dispatchAction({
      type: 'highlight',
      seriesIndex,
      dataIndex
    });
  }
}

// 注册到图表注册表
if (typeof chartRegistry !== 'undefined') {
  chartRegistry.register('mixed', MixedChart, {
    name: '混合图表',
    description: '柱状图+折线图组合，适用于需求对比、趋势分析',
    category: 'comparison',
    icon: '📊',
    supports: ['timeSeries', 'comparison', 'multiMetric']
  });
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MixedChart;
}
