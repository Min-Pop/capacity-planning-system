/**
 * ChartRenderer - 多维度图表渲染器（支持项目级系数）
 */

class ChartRenderer {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.chart = null;
    this.currentData = null;
  }

  render(type, data, mapping, options = {}) {
    this.currentData = data;

    if (this.chart) {
      this.chart.dispose();
      this.chart = null;
    }

    switch (type) {
      case 'bar': return this._renderBar(data, mapping, options);
      case 'line': return this._renderLine(data, mapping, options);
      case 'pie': return this._renderPie(data, mapping, options);
      case 'mixed': return this._renderMixed(data, mapping, options);
      case 'table': return this._renderTable(data, mapping, options);
      case 'pivot': return this._renderPivot(data, mapping, options);
      case 'manpower_breakdown': return this._renderManpowerBreakdown(data, mapping, options);
      default: return this._renderBar(data, mapping, options);
    }
  }

  _renderBar(data, mapping, options) {
    const { x, y, series } = mapping;
    const isStack = options.stack === true;

    let seriesData = [];
    if (series && series.field) {
      const seriesValues = [...new Set(data.map(d => d[series.field]))];
      seriesData = seriesValues.map((sv, idx) => ({
        name: sv,
        type: 'bar',
        stack: isStack ? 'total' : null,
        data: data.map(d => d[series.field] === sv ? (d[y.field] || 0) : 0),
        itemStyle: { color: this._getColor(idx) }
      }));
    } else {
      seriesData = [{
        name: y.label || y.field,
        type: 'bar',
        data: data.map(d => d[y.field] || 0),
        itemStyle: { color: y.color || '#0ea5e9' }
      }];
    }

    const option = {
      tooltip: { trigger: 'axis' },
      legend: { data: seriesData.map(s => s.name), textStyle: { color: '#94a3b8' } },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'category',
        data: data.map(d => d[x.field]),
        axisLabel: { color: '#64748b', rotate: x.rotate || 0 }
      },
      yAxis: {
        type: 'value',
        name: y.label,
        axisLabel: { color: '#64748b' }
      },
      series: seriesData
    };

    this.chart = echarts.init(this.container);
    this.chart.setOption(option);
    this.chart.on('click', params => options.onClick && options.onClick(data[params.dataIndex]));
    return this.chart;
  }

  _renderPie(data, mapping, options) {
    const { category, value } = mapping;
    const pieData = data.map(d => ({ name: d[category.field], value: d[value.field] || 0 }));

    const option = {
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: { orient: 'vertical', right: 10, top: 'center', textStyle: { color: '#94a3b8' } },
      series: [{
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['35%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: { borderRadius: 8, borderColor: '#1e293b', borderWidth: 2 },
        label: { show: false },
        data: pieData
      }]
    };

    this.chart = echarts.init(this.container);
    this.chart.setOption(option);
    this.chart.on('click', params => {
      const row = data.find(d => d[category.field] === params.name);
      options.onClick && options.onClick(row);
    });
    return this.chart;
  }

  _renderMixed(data, mapping, options) {
    const { x, bars = [], lines = [] } = mapping;
    const series = [];

    bars.forEach((bar, idx) => {
      series.push({
        name: bar.label || bar.field,
        type: 'bar',
        data: data.map(d => d[bar.field] || 0),
        itemStyle: { color: bar.color || this._getColor(idx) },
        yAxisIndex: bar.yAxisIndex || 0
      });
    });

    lines.forEach((line, idx) => {
      series.push({
        name: line.label || line.field,
        type: 'line',
        smooth: true,
        data: data.map(d => d[line.field] || 0),
        itemStyle: { color: line.color || this._getColor(idx + bars.length) },
        yAxisIndex: line.yAxisIndex || 1
      });
    });

    const option = {
      tooltip: { trigger: 'axis' },
      legend: { textStyle: { color: '#94a3b8' } },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'category',
        data: data.map(d => d[x.field]),
        axisLabel: { color: '#64748b', rotate: x.rotate || 0 }
      },
      yAxis: [
        { type: 'value', name: bars[0]?.label || '', position: 'left', axisLabel: { color: '#64748b' } },
        { type: 'value', name: lines[0]?.label || '', position: 'right', axisLabel: { color: '#64748b' } }
      ],
      series
    };

    this.chart = echarts.init(this.container);
    this.chart.setOption(option);
    return this.chart;
  }

  /**
   * 人力类型细分图表（新增）
   */
  _renderManpowerBreakdown(data, mapping, options) {
    // 提取所有人力类型的需求
    const manpowerTypes = new Set();
    const stageNames = {};

    data.forEach(item => {
      if (item._manpowerBreakdown) {
        Object.values(item._manpowerBreakdown).forEach(mp => {
          manpowerTypes.add(mp.type);
          stageNames[mp.stage] = mp.stageName;
        });
      }
    });

    const mpTypes = Array.from(manpowerTypes);
    const stages = Object.keys(stageNames);

    // 按阶段分组，计算各人力类型的需求
    const series = mpTypes.map((mpType, idx) => ({
      name: this._getManpowerTypeName(mpType),
      type: 'bar',
      stack: 'total',
      data: stages.map(stage => {
        let total = 0;
        data.forEach(item => {
          if (item._manpowerBreakdown) {
            Object.values(item._manpowerBreakdown).forEach(mp => {
              if (mp.stage === stage && mp.type === mpType) {
                total += mp.totalDemand;
              }
            });
          }
        });
        return parseFloat(total.toFixed(2));
      }),
      itemStyle: { color: this._getColor(idx) }
    }));

    const option = {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: { textStyle: { color: '#94a3b8' } },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'category',
        data: stages.map(s => stageNames[s]),
        axisLabel: { color: '#64748b' }
      },
      yAxis: {
        type: 'value',
        name: '需求人力（人）',
        axisLabel: { color: '#64748b' }
      },
      series
    };

    this.chart = echarts.init(this.container);
    this.chart.setOption(option);
    return this.chart;
  }

  _renderTable(data, mapping, options) {
    const columns = mapping.columns || Object.keys(data[0] || {}).filter(k => !k.startsWith('_'));

    let html = '<table class="analysis-table">';
    html += '<thead><tr>' + columns.map(col => {
      const label = mapping.labels?.[col] || col;
      return `<th>${label}</th>`;
    }).join('') + '</tr></thead>';

    html += '<tbody>' + data.map(row => '<tr>' + columns.map(col => {
      const value = row[col];
      return `<td>${this._formatValue(value, col)}</td>`;
    }).join('') + '</tr>').join('') + '</tbody></table>';

    this.container.innerHTML = html;
    this._addTableStyle();
    return null;
  }

  _renderPivot(data, mapping, options) {
    const { rowDim, colDim, valueField } = mapping;
    const pivot = this._generatePivot(data, rowDim, colDim, valueField);

    let html = '<table class="analysis-table pivot-table">';
    html += '<thead><tr><th>' + (mapping.rowLabel || rowDim) + '</th>';
    pivot.columns.forEach(col => html += `<th>${col}</th>`);
    html += '<th>合计</th></tr></thead>';

    html += '<tbody>' + pivot.data.map((row, idx) => {
      const isTotal = row[rowDim] === '合计';
      return (isTotal ? '<tr class="total-row">' : '<tr>') +
        `<td><strong>${row[rowDim]}</strong></td>` +
        pivot.columns.map(col => `<td>${this._formatValue(row[col], valueField)}</td>`).join('') +
        `<td><strong>${this._formatValue(row._total, valueField)}</strong></td>` +
        '</tr>';
    }).join('') + '</tbody></table>';

    this.container.innerHTML = html;
    this._addTableStyle();
    return null;
  }

  _generatePivot(data, rowDim, colDim, valueField) {
    const rowValues = [...new Set(data.map(d => d[rowDim]))].sort();
    const colValues = [...new Set(data.map(d => d[colDim]))].sort();

    const matrix = rowValues.map(row => {
      const rowData = { [rowDim]: row };
      colValues.forEach(col => {
        const cell = data.find(d => d[rowDim] === row && d[colDim] === col);
        rowData[col] = cell ? (cell[valueField] || 0) : 0;
      });
      rowData._total = colValues.reduce((sum, col) => sum + (rowData[col] || 0), 0);
      return rowData;
    });

    const totalRow = { [rowDim]: '合计' };
    colValues.forEach(col => {
      totalRow[col] = matrix.reduce((sum, row) => sum + (row[col] || 0), 0);
    });
    totalRow._total = matrix.reduce((sum, row) => sum + (row._total || 0), 0);
    matrix.push(totalRow);

    return { rows: rowValues, columns: colValues, data: matrix };
  }

  _addTableStyle() {
    if (document.getElementById('analysis-table-style')) return;
    const style = document.createElement('style');
    style.id = 'analysis-table-style';
    style.textContent = `
      .analysis-table { width: 100%; border-collapse: collapse; font-size: 13px; }
      .analysis-table th { background: rgba(15,23,42,0.8); color: #94a3b8; padding: 10px; text-align: left; border-bottom: 1px solid rgba(148,163,184,0.1); }
      .analysis-table td { padding: 10px; border-bottom: 1px solid rgba(148,163,184,0.05); color: #e2e8f0; }
      .analysis-table tr:hover { background: rgba(56,189,248,0.05); }
      .pivot-table .total-row { background: rgba(56,189,248,0.1); font-weight: 600; }
      .pivot-table .total-row td { color: #38bdf8; }
    `;
    document.head.appendChild(style);
  }

  _getColor(indexOrName) {
    const colors = ['#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];
    if (typeof indexOrName === 'string') {
      const colorMap = { '惠州': '#0ea5e9', '溧阳': '#10b981', '机装': '#0ea5e9', '电装': '#8b5cf6', '调试': '#f59e0b' };
      if (colorMap[indexOrName]) return colorMap[indexOrName];
    }
    return colors[Math.abs(indexOrName) % colors.length];
  }

  _getManpowerTypeName(code) {
    const names = {
      rd_mechanical: '研发机械',
      rd_electrical: '研发电气',
      machine_worker: '机装人力',
      elec_worker: '电装人力',
      debugger: '调试人力',
      ship_worker: '出货人力'
    };
    return names[code] || code;
  }

  _formatValue(value, field) {
    if (value === null || value === undefined) return '-';
    if (typeof value === 'number') {
      if (field.includes('percentage')) return value.toFixed(1) + '%';
      if (field.includes('manpower') || field.includes('demand')) return value.toFixed(1);
      return value.toLocaleString();
    }
    return String(value);
  }

  resize() { if (this.chart) this.chart.resize(); }
  destroy() { if (this.chart) { this.chart.dispose(); this.chart = null; } }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ChartRenderer;
}
