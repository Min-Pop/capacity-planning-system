/**
 * 图表渲染组件 - 支持 pie / bar / line / combo（折线+柱形）
 */

import { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';

const TECH_COLORS = ['#00d4ff', '#7c3aed', '#00ff88', '#f59e0b', '#ff3366', '#3b82f6', '#ec4899', '#8b5cf6'];

export function ChartRenderer({ config, data, loading = false }) {
    const chartRef = useRef(null);
    const chartInstance = useRef(null);
    const [isReady, setIsReady] = useState(false);
    const [error, setError] = useState(null);

    // 初始化图表
    useEffect(() => {
        let rafId;
        let timeoutId;

        const initChart = () => {
            if (!chartRef.current) {
                timeoutId = setTimeout(initChart, 50);
                return;
            }
            if (chartInstance.current) return;

            try {
                chartInstance.current = echarts.init(chartRef.current, 'dark', { renderer: 'canvas' });
                setIsReady(true);
                setError(null);
                rafId = requestAnimationFrame(() => chartInstance.current?.resize());
            } catch (err) {
                console.error('Failed to init echarts:', err);
                setError('图表初始化失败');
            }
        };

        initChart();

        return () => {
            clearTimeout(timeoutId);
            cancelAnimationFrame(rafId);
            if (chartInstance.current) {
                chartInstance.current.dispose();
                chartInstance.current = null;
            }
        };
    }, []);

    // 更新图表配置
    useEffect(() => {
        if (!chartInstance.current || !isReady) return;

        const option = generateOption(config, data);
        chartInstance.current.setOption(option, true);
        chartInstance.current.resize();
    }, [config, data, isReady]);

    // 响应式
    useEffect(() => {
        if (!chartRef.current || !chartInstance.current) return;
        const ro = new ResizeObserver(() => chartInstance.current?.resize());
        ro.observe(chartRef.current);
        return () => ro.disconnect();
    }, [isReady]);

    if (loading) {
        return (
            <div className="w-full h-[296px] flex flex-col items-center justify-center gap-3">
                <div className="w-8 h-8 rounded-full border-2 border-[rgba(0,212,255,0.2)] border-t-[#00d4ff] animate-spin" />
                <span className="text-xs text-[#64748b]">正在加载图表数据…</span>
            </div>
        );
    }

    if (error) {
        return <div className="w-full h-[296px] flex items-center justify-center text-red-400">{error}</div>;
    }

    return (
        <div ref={chartRef} className="w-full h-[296px] rounded-lg bg-transparent" />
    );
}

// 生成 ECharts 配置
function generateOption(config, data) {
    if (!data || data.length === 0) {
        return {
            backgroundColor: 'transparent',
            title: { text: '暂无数据', left: 'center', top: 'center', textStyle: { color: '#64748b', fontSize: 14 } }
        };
    }

    const { chartType } = config;

    const baseOption = {
        backgroundColor: 'transparent',
        color: TECH_COLORS,
        tooltip: {
            backgroundColor: 'rgba(10, 14, 26, 0.95)',
            borderColor: 'rgba(0, 212, 255, 0.3)',
            textStyle: { color: '#ffffff' },
            borderRadius: 8,
            padding: 12
        },
        legend: {
            show: true,
            bottom: 4,
            textStyle: { color: '#94a3b8', fontSize: 11 },
            itemWidth: 12,
            itemHeight: 12
        },
        grid: { left: '3%', right: '4%', bottom: '36px', top: '52px', containLabel: true }
    };

    switch (chartType) {
        case 'pie':
            return generatePieOption(config, data, baseOption);
        case 'bar':
            return generateBarOption(config, data, baseOption);
        case 'line':
            return generateLineOption(config, data, baseOption);
        case 'combo':
            return generateComboOption(config, data, baseOption);
        case 'stackBar':
            return generateStackBarOption(config, data, baseOption);
        default:
            return generateBarOption(config, data, baseOption);
    }
}

function generatePieOption(config, data, baseOption) {
    const { dimensions = [], measures = [] } = config;
    const dimKey = dimensions[0];
    const measureKey = measures[0];

    const sorted = [...data].sort((a, b) => (Number(b[measureKey]) || 0) - (Number(a[measureKey]) || 0));
    const source = sorted.slice(0, 8);
    const otherValue = sorted.slice(8).reduce((sum, item) => sum + (Number(item[measureKey]) || 0), 0);

    const pieData = source.map(d => ({
        name: String(d[dimKey]).length > 18 ? `${String(d[dimKey]).slice(0, 18)}…` : d[dimKey],
        value: d[measureKey]
    }));
    if (otherValue > 0) pieData.push({ name: '其他', value: otherValue });

    return {
        ...baseOption,
        tooltip: { ...baseOption.tooltip, trigger: 'item', formatter: '{b}: {c} ({d}%)' },
        legend: {
            ...baseOption.legend,
            type: 'scroll',
            orient: 'vertical',
            right: 4,
            top: 'middle',
            width: '28%',
            formatter: (name) => (name.length > 8 ? name.slice(0, 8) + '…' : name)
        },
        series: [{
            type: 'pie',
            radius: ['30%', '54%'],
            center: ['30%', '48%'],
            avoidLabelOverlap: true,
            itemStyle: { borderRadius: 6, borderColor: '#0a0e1a', borderWidth: 2 },
            label: {
                show: true,
                position: 'outside',
                formatter: (p) => `{name|${p.name}}\n{val|${p.value}} {pct|(${p.percent}%)}`,
                rich: {
                    name: { fontSize: 11, color: '#94a3b8', lineHeight: 16 },
                    val: { fontSize: 12, color: '#e2e8f0', fontWeight: 'bold' },
                    pct: { fontSize: 11, color: '#00d4ff' }
                }
            },
            labelLine: { show: true, length: 8, length2: 8, lineStyle: { color: 'rgba(148, 163, 184, 0.3)' } },
            data: pieData
        }]
    };
}

function generateBarOption(config, data, baseOption) {
    const { dimensions = [], measures = [] } = config;
    const dimKey = dimensions[0];
    const measureKey = measures[0];

    let validData = data.filter(d => d[dimKey] != null && d[measureKey] != null);
    if (validData.some(d => d._sortKey !== undefined)) {
        validData = [...validData].sort((a, b) => (a._sortKey || 0) - (b._sortKey || 0));
    }

    return {
        ...baseOption,
        tooltip: { ...baseOption.tooltip, trigger: 'axis' },
        xAxis: {
            type: 'category',
            data: validData.map(d => d[dimKey]),
            axisLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.2)' } },
            axisLabel: { color: '#94a3b8', fontSize: 11, rotate: 30 },
            axisTick: { show: false }
        },
        yAxis: {
            type: 'value',
            splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.1)' } },
            axisLabel: { color: '#94a3b8', fontSize: 11 }
        },
        series: [{
            type: 'bar',
            data: validData.map(d => d[measureKey]),
            barWidth: '50%',
            itemStyle: {
                borderRadius: [4, 4, 0, 0],
                color: {
                    type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
                    colorStops: [{ offset: 0, color: TECH_COLORS[0] }, { offset: 1, color: TECH_COLORS[1] }]
                }
            }
        }]
    };
}

function generateLineOption(config, data, baseOption) {
    const { dimensions = [], measures = [] } = config;
    const dimKey = dimensions[0];
    const measureKey = measures[0];

    let validData = data.filter(d => d[dimKey] != null && d[measureKey] != null);
    if (validData.some(d => d._sortKey !== undefined)) {
        validData = [...validData].sort((a, b) => (a._sortKey || 0) - (b._sortKey || 0));
    }

    return {
        ...baseOption,
        tooltip: { ...baseOption.tooltip, trigger: 'axis' },
        xAxis: {
            type: 'category',
            data: validData.map(d => d[dimKey]),
            axisLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.2)' } },
            axisLabel: { color: '#94a3b8', fontSize: 11, interval: 0, rotate: 30 },
            axisTick: { show: false }
        },
        yAxis: {
            type: 'value',
            splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.1)' } },
            axisLabel: { color: '#94a3b8', fontSize: 11 }
        },
        series: [{
            type: 'line',
            data: validData.map(d => d[measureKey]),
            smooth: true,
            symbol: 'circle',
            symbolSize: 6,
            lineStyle: { width: 2 },
            areaStyle: {
                opacity: 0.2,
                color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: TECH_COLORS[0] }, { offset: 1, color: 'transparent' }] }
            }
        }]
    };
}

// 组合图：柱形 + 折线（双Y轴）
function generateComboOption(config, data, baseOption) {
    const { dimensions = [], measures = [] } = config;
    const dimKey = dimensions[0];
    const barKey = measures[0];      // 柱形数据键
    const lineKey = measures[1];     // 折线数据键

    let validData = data.filter(d => d[dimKey] != null);
    if (validData.some(d => d._sortKey !== undefined)) {
        validData = [...validData].sort((a, b) => (a._sortKey || 0) - (b._sortKey || 0));
    }
    const barName = config.barName || '需求';
    const lineName = config.lineName || '可用';

    return {
        ...baseOption,
        tooltip: { ...baseOption.tooltip, trigger: 'axis' },
        legend: { ...baseOption.legend, data: [barName, lineName] },
        xAxis: {
            type: 'category',
            data: validData.map(d => d[dimKey]),
            axisLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.2)' } },
            axisLabel: { color: '#94a3b8', fontSize: 11 },
            axisTick: { show: false }
        },
        yAxis: [
            {
                type: 'value',
                name: barName,
                nameTextStyle: { color: '#94a3b8', fontSize: 10 },
                splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.1)' } },
                axisLabel: { color: '#94a3b8', fontSize: 11 }
            },
            {
                type: 'value',
                name: lineName,
                nameTextStyle: { color: '#94a3b8', fontSize: 10 },
                splitLine: { show: false },
                axisLabel: { color: '#94a3b8', fontSize: 11 }
            }
        ],
        series: [
            {
                name: barName,
                type: 'bar',
                data: validData.map(d => d[barKey]),
                barWidth: '40%',
                label: {
                    show: true,
                    position: 'top',
                    distance: 6,
                    color: '#ffffff',
                    fontSize: 12,
                    fontWeight: 700,
                    backgroundColor: 'rgba(15, 23, 42, 0.78)',
                    borderColor: 'rgba(255, 255, 255, 0.18)',
                    borderWidth: 1,
                    borderRadius: 4,
                    padding: [2, 4],
                    formatter: (params) => {
                        const val = params.value;
                        if (val >= 10000) return (val / 10000).toFixed(1) + '万';
                        return String(val);
                    }
                },
                itemStyle: {
                    borderRadius: [4, 4, 0, 0],
                    color: {
                        type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
                        colorStops: [{ offset: 0, color: TECH_COLORS[0] }, { offset: 1, color: TECH_COLORS[1] }]
                    }
                }
            },
            {
                name: lineName,
                type: 'line',
                yAxisIndex: 1,
                data: validData.map(d => d[lineKey]),
                smooth: true,
                symbol: 'circle',
                symbolSize: 6,
                lineStyle: { width: 2, color: TECH_COLORS[2] },
                itemStyle: { color: TECH_COLORS[2] }
            }
        ]
    };
}

// 堆叠柱形图
function generateStackBarOption(config, data, baseOption) {
    const { dimensions = [], seriesKeys = [], seriesNames = {} } = config;
    const dimKey = dimensions[0];

    let validData = data.filter(d => d[dimKey] != null);

    // 按 _sortKey 智能排序（支持 202601, 202602... 格式）
    if (validData.some(d => d._sortKey !== undefined)) {
        validData = [...validData].sort((a, b) => (a._sortKey || 0) - (b._sortKey || 0));
    }

    // 去重并保持排序后的顺序
    const categoryMap = new Map();
    validData.forEach(d => {
        if (!categoryMap.has(d[dimKey])) {
            categoryMap.set(d[dimKey], d);
        }
    });
    const categories = [...categoryMap.keys()];

    // 计算每列总和用于顶部总计标签
    const totals = categories.map(cat => {
        const item = categoryMap.get(cat);
        return seriesKeys.reduce((sum, key) => sum + (item ? (item[key] || 0) : 0), 0);
    });

    const series = seriesKeys.map((key, idx) => ({
        name: seriesNames[key] || key,
        type: 'bar',
        stack: 'total',
        emphasis: { focus: 'series' },
        data: categories.map(cat => {
            const item = categoryMap.get(cat);
            return item ? (item[key] || 0) : 0;
        }),
        label: {
            show: true,
            position: 'inside',
            fontSize: 10,
            color: '#ffffff',
            textShadowColor: 'rgba(0,0,0,0.5)',
            textShadowBlur: 2,
            formatter: (params) => params.value >= 5 ? params.value : ''
        },
        itemStyle: { borderRadius: idx === seriesKeys.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0] }
    }));

    // 添加透明总计标签系列（显示在堆叠柱顶部）
    series.push({
        name: '_total',
        type: 'bar',
        barGap: '-100%',
        data: totals,
        label: {
            show: true,
            position: 'top',
            fontSize: 11,
            fontWeight: 'bold',
            color: '#e2e8f0',
            formatter: (params) => params.value > 0 ? params.value : ''
        },
        itemStyle: { color: 'transparent' },
        tooltip: { show: false },
        silent: true,
        z: 10
    });

    return {
        ...baseOption,
        tooltip: { ...baseOption.tooltip, trigger: 'axis' },
        legend: { ...baseOption.legend, data: seriesKeys.map(k => seriesNames[k] || k) },
        xAxis: {
            type: 'category',
            data: categories,
            axisLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.2)' } },
            axisLabel: { color: '#94a3b8', fontSize: 11 },
            axisTick: { show: false }
        },
        yAxis: {
            type: 'value',
            splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.1)' } },
            axisLabel: { color: '#94a3b8', fontSize: 11 }
        },
        series
    };
}

export default ChartRenderer;
