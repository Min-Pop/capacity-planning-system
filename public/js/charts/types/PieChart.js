/**
 * PieChart - 饼图实现
 * 
 * 适用场景：阶段分布、占比分析、分类统计
 */

class PieChart extends BaseChart {
  /**
   * 初始化配置
   */
  _initConfig(config) {
    return {
      ...super._initConfig(config),
      // 饼图特有配置
      radius: config.radius || ['40%', '70%'],  // 内外半径（支持环形）
      center: config.center || ['50%', '50%'],   // 中心位置
      roseType: config.roseType || false,        // 玫瑰图模式
      
      // 标签配置
      label: {
        show: config.showLabel !== false,
        formatter: config.labelFormatter || '{b}: {c} ({d}%)',
        ...config.label
      },
      
      // 图例配置
      legend: {
        orient: config.legendOrient || 'vertical',
        left: config.legendLeft || 'left',
        ...config.legend
      },
      
      // 颜色配置（阶段颜色映射）
      colorMap: config.colorMap || {
        '设计中': '#64748b',
        '采购中': '#f59e0b',
        '待发料': '#8b5cf6',
        '机装中': '#38bdf8',
        '电装中': '#0ea5e9',
        '调试中': '#a855f7',
        'FAT中': '#ec4899',
        '待发货': '#10b981',
        '已发货': '#059669'
      }
    };
  }
  
  /**
   * 构建 ECharts 配置
   */
  _buildOption(data) {
    // 数据转换
    const seriesData = this._transformData(data);
    
    return {
      title: this.config.title ? {
        text: this.config.title,
        subtext: this.config.subtitle,
        left: 'center',
        textStyle: { color: '#f1f5f9', fontSize: 16 },
        subtextStyle: { color: '#64748b' }
      } : undefined,
      
      tooltip: this.config.showTooltip ? {
        trigger: 'item',
        backgroundColor: 'rgba(30, 41, 59, 0.9)',
        borderColor: 'rgba(148, 163, 184, 0.2)',
        textStyle: { color: '#f1f5f9' },
        formatter: (params) => {
          return `<div style="font-weight:600">${params.name}</div>
                  <div>数量: <b>${params.value}</b></div>
                  <div>占比: <b>${params.percent}%</b></div>`;
        }
      } : undefined,
      
      legend: this.config.showLegend ? {
        orient: this.config.legend.orient,
        left: this.config.legend.left,
        textStyle: { color: '#94a3b8' },
        pageTextStyle: { color: '#94a3b8' }
      } : undefined,
      
      series: [{
        name: this.config.title || '分布',
        type: 'pie',
        radius: this.config.radius,
        center: this.config.center,
        roseType: this.config.roseType,
        
        data: seriesData,
        
        // 标签
        label: {
          show: this.config.label.show,
          formatter: this.config.label.formatter,
          color: '#94a3b8'
        },
        labelLine: {
          lineStyle: { color: 'rgba(148, 163, 184, 0.3)' }
        },
        
        // 高亮样式
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          },
          label: {
            show: true,
            fontSize: 14,
            fontWeight: 'bold'
          }
        },
        
        // 动画
        animationType: 'scale',
        animationEasing: 'elasticOut',
        animationDelay: (idx) => Math.random() * 200
      }]
    };
  }
  
  /**
   * 数据转换
   * @private
   */
  _transformData(data) {
    // 支持多种数据格式
    // 格式1: { "设计中": 100, "采购中": 50 }
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      return Object.entries(data).map(([name, value]) => ({
        name,
        value: typeof value === 'number' ? value : (value.value || 0),
        itemStyle: {
          color: this.config.colorMap[name] || undefined
        }
      }));
    }
    
    // 格式2: [{ name: "设计中", value: 100 }]
    if (Array.isArray(data)) {
      return data.map(item => ({
        name: item.name || item.label || item.dimension,
        value: item.value || item.count || item.metric || 0,
        itemStyle: {
          color: item.color || this.config.colorMap[item.name] || undefined
        }
      }));
    }
    
    return [];
  }
  
  /**
   * 选中某个扇区
   * @param {string} name - 扇区名称
   */
  selectSector(name) {
    if (!this._echartsInstance) return;
    this._echartsInstance.dispatchAction({
      type: 'highlight',
      name: name
    });
  }
  
  /**
   * 取消选中
   */
  unselectAll() {
    if (!this._echartsInstance) return;
    this._echartsInstance.dispatchAction({
      type: 'downplay'
    });
  }
}

// 注册到图表注册表
if (typeof chartRegistry !== 'undefined') {
  chartRegistry.register('pie', PieChart, {
    name: '饼图',
    description: '适用于展示占比分布，如阶段分布、分类统计',
    category: 'distribution',
    icon: '🥧',
    supports: ['categorical', 'percentage']
  });
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PieChart;
}
