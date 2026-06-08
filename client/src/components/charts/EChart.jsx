import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';

// 科技风格配色方案
const TECH_COLORS = {
    primary: '#00d4ff',
    secondary: '#7c3aed',
    success: '#00ff88',
    warning: '#f59e0b',
    danger: '#ff3366',
    info: '#3b82f6',
    // 扩展配色
    palette: ['#00d4ff', '#7c3aed', '#00ff88', '#f59e0b', '#ff3366', '#3b82f6', '#ec4899', '#8b5cf6']
};

// ECharts 科技风格深色主题默认配置
const defaultTheme = {
    backgroundColor: 'transparent',
    textStyle: { color: '#94a3b8' },
    title: { 
    textStyle: { color: '#ffffff', fontWeight: 'bold' },
    subtextStyle: { color: '#64748b' }
    },
    legend: { 
    textStyle: { color: '#94a3b8' },
    pageTextStyle: { color: '#94a3b8' }
    },
    tooltip: {
    backgroundColor: 'rgba(10, 14, 26, 0.95)',
    borderColor: 'rgba(0, 212, 255, 0.3)',
    borderWidth: 1,
    textStyle: { color: '#ffffff' },
    padding: 12,
    borderRadius: 8,
    backdropFilter: 'blur(8px)'
    },
    xAxis: {
    axisLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.2)' } },
    axisLabel: { color: '#64748b' },
    splitLine: { show: false },
    axisTick: { show: false }
    },
    yAxis: {
    axisLine: { show: false },
    axisLabel: { color: '#64748b' },
    splitLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.1)' } },
    axisTick: { show: false }
    },
    grid: {
    left: '3%',
    right: '4%',
    bottom: '3%',
    top: '15%',
    containLabel: true
    }
};

/**
 * EChart 组件 - 科技风格 ECharts 图表封装
 * @param {Object} props
 * @param {Object} props.option - ECharts 配置
 * @param {string} props.className - 容器类名
 * @param {Function} props.onClick - 点击事件回调
 */
export function EChart({ option, className, onClick }) {
    const chartRef = useRef(null);
    const chartInstance = useRef(null);

    useEffect(() => {
    if (!chartRef.current) return;
    
    // 初始化图表
    chartInstance.current = echarts.init(chartRef.current);
    
    // 合并默认配置并设置
    const mergedOption = {
            ...defaultTheme,
            ...option,
            // 深度合并系列配置
            series: option.series?.map(s => ({
        ...s,
        // 默认标签样式
        label: {
                    color: '#94a3b8',
                    ...s.label
        }
            }))
    };
    
    chartInstance.current.setOption(mergedOption);
    
    // 绑定点击事件
    if (onClick) {
            chartInstance.current.on('click', onClick);
    }
    
    // 响应式处理
    const handleResize = () => {
            chartInstance.current?.resize();
    };
    
    window.addEventListener('resize', handleResize);
    
    return () => {
            window.removeEventListener('resize', handleResize);
            chartInstance.current?.dispose();
    };
    }, []);

    // 配置更新时重新渲染
    useEffect(() => {
    if (chartInstance.current && option) {
            chartInstance.current.setOption(option, { notMerge: true });
    }
    }, [option]);

    return <div ref={chartRef} className={className} style={{ width: '100%', height: '100%' }} />;
}

/**
 * CapacityChart 组件 - 产能图表（科技风格）
 */
export function CapacityChart({ data, timeRange = 'monthly' }) {
    const xData = timeRange === 'weekly' 
    ? Array.from({ length: 12 }, (_, i) => `W${i + 1}`)
    : ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

    const option = {
    color: TECH_COLORS.palette,
    tooltip: { 
            trigger: 'axis',
            backgroundColor: 'rgba(10, 14, 26, 0.95)',
            borderColor: 'rgba(0, 212, 255, 0.3)',
            textStyle: { color: '#ffffff' }
    },
    legend: { 
            data: ['需求', '计划', '实际'],
            top: 0,
            textStyle: { color: '#94a3b8' }
    },
    grid: { top: '15%' },
    xAxis: { 
            type: 'category', 
            data: xData,
            axisLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.2)' } },
            axisLabel: { color: '#64748b' }
    },
    yAxis: [
            { 
        type: 'value', 
        name: '台数', 
        position: 'left',
        splitLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.1)' } }
            },
            { 
        type: 'value', 
        name: '负荷率%', 
        position: 'right', 
        max: 120,
        splitLine: { show: false }
            }
    ],
    series: [
            {
        name: '需求',
        type: 'bar',
        data: data?.demand || Array.from({ length: 12 }, () => Math.floor(Math.random() * 50 + 100)),
        itemStyle: { 
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#00d4ff' },
            { offset: 1, color: 'rgba(0, 212, 255, 0.3)' }
                    ])
        },
        label: {
                    show: true,
                    position: 'top',
                    color: '#00d4ff',
                    fontSize: 10,
                    formatter: '{c}'
        }
            },
            {
        name: '计划',
        type: 'bar',
        data: data?.plan || Array.from({ length: 12 }, () => Math.floor(Math.random() * 40 + 90)),
        itemStyle: { 
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#00ff88' },
            { offset: 1, color: 'rgba(0, 255, 136, 0.3)' }
                    ])
        },
        label: {
                    show: true,
                    position: 'top',
                    color: '#00ff88',
                    fontSize: 10,
                    formatter: '{c}'
        }
            },
            {
        name: '实际',
        type: 'line',
        yAxisIndex: 1,
        data: data?.actual || Array.from({ length: 12 }, () => Math.floor(Math.random() * 30 + 70)),
        itemStyle: { color: '#f59e0b' },
        lineStyle: { width: 3, shadowBlur: 10, shadowColor: 'rgba(245, 158, 11, 0.5)' },
        symbol: 'circle',
        symbolSize: 8,
        label: {
                    show: true,
                    position: 'top',
                    color: '#f59e0b',
                    fontSize: 10,
                    formatter: '{c}'
        }
            }
    ]
    };

    return <EChart option={option} className="w-full h-full min-h-[250px]" />;
}

/**
 * ManpowerChart 组件 - 人力需求图表（科技风格）
 */
export function ManpowerChart({ data, timeRange = 'monthly' }) {
    const xData = timeRange === 'weekly'
    ? Array.from({ length: 12 }, (_, i) => `W${i + 1}`)
    : ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

    const option = {
    color: TECH_COLORS.palette,
    tooltip: { 
            trigger: 'axis',
            backgroundColor: 'rgba(10, 14, 26, 0.95)',
            borderColor: 'rgba(0, 212, 255, 0.3)'
    },
    legend: { 
            data: ['需求人力', '现有人力'],
            top: 0,
            textStyle: { color: '#94a3b8' }
    },
    grid: { top: '15%' },
    xAxis: { 
            type: 'category', 
            data: xData,
            axisLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.2)' } },
            axisLabel: { color: '#64748b' }
    },
    yAxis: { 
            type: 'value', 
            name: '人数',
            splitLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.1)' } }
    },
    series: [
            {
        name: '需求人力',
        type: 'bar',
        data: data?.demand || Array.from({ length: 12 }, () => Math.floor(Math.random() * 50 + 150)),
        itemStyle: { 
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#00d4ff' },
            { offset: 1, color: 'rgba(0, 212, 255, 0.3)' }
                    ])
        },
        label: {
                    show: true,
                    position: 'top',
                    color: '#00d4ff',
                    fontSize: 10,
                    formatter: '{c}'
        }
            },
            {
        name: '现有人力',
        type: 'line',
        data: data?.current || Array.from({ length: 12 }, () => 180),
        itemStyle: { color: '#00ff88' },
        lineStyle: { type: 'dashed', width: 2 },
        symbol: 'circle',
        symbolSize: 6,
        label: {
                    show: true,
                    position: 'top',
                    color: '#00ff88',
                    fontSize: 10,
                    formatter: '{c}'
        }
            }
    ]
    };

    return <EChart option={option} className="w-full h-full min-h-[250px]" />;
}

/**
 * ManpowerGapChart 组件 - 人力缺口图表（科技风格）
 */
export function ManpowerGapChart({ data, timeRange = 'monthly' }) {
    const xData = timeRange === 'weekly'
    ? Array.from({ length: 12 }, (_, i) => `W${i + 1}`)
    : ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

    const gapData = data?.gap || Array.from({ length: 12 }, () => Math.floor(Math.random() * 40 - 20));

    const option = {
    color: TECH_COLORS.palette,
    tooltip: { 
            trigger: 'axis',
            backgroundColor: 'rgba(10, 14, 26, 0.95)',
            borderColor: 'rgba(0, 212, 255, 0.3)',
            formatter: (params) => {
        const value = params[0].value;
        const type = value >= 0 ? '富余' : '缺口';
        return `${params[0].name}<br/>${type}: ${Math.abs(value)}人`;
            }
    },
    grid: { top: '10%' },
    xAxis: { 
            type: 'category', 
            data: xData,
            axisLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.2)' } },
            axisLabel: { color: '#64748b' }
    },
    yAxis: { 
            type: 'value', 
            name: '人数',
            splitLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.1)' } }
    },
    series: [{
            type: 'bar',
            data: gapData,
            itemStyle: {
        color: (params) => {
                    const isPositive = params.value >= 0;
                    return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: isPositive ? '#00ff88' : '#ff3366' },
            { offset: 1, color: isPositive ? 'rgba(0, 255, 136, 0.3)' : 'rgba(255, 51, 102, 0.3)' }
                    ]);
        },
        borderRadius: [4, 4, 0, 0]
            },
            label: {
        show: true,
        position: 'top',
        color: '#e2e8f0',
        fontSize: 10,
        formatter: (params) => {
                    const value = params.value;
                    return value > 0 ? `+${value}` : value;
        }
            }
    }]
    };

    return <EChart option={option} className="w-full h-full min-h-[250px]" />;
}

/**
 * StageDistributionChart 组件 - 阶段分布饼图（科技风格）
 */
export function StageDistributionChart({ data }) {
    const option = {
    color: TECH_COLORS.palette,
    tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(10, 14, 26, 0.95)',
            borderColor: 'rgba(0, 212, 255, 0.3)'
    },
    legend: {
            type: 'scroll',
            orient: 'vertical',
            right: 4,
            top: 'center',
            width: '28%',
            textStyle: { color: '#94a3b8', fontSize: 11 },
            tooltip: { show: true },
            pageIconColor: '#00d4ff',
            pageTextStyle: { color: '#94a3b8' },
            formatter: (name) => (name.length > 8 ? name.slice(0, 8) + '…' : name)
    },
    series: [{
            type: 'pie',
            radius: ['36%', '62%'],
            center: ['32%', '50%'],
            avoidLabelOverlap: true,
            itemStyle: {
        borderRadius: 6,
        borderColor: '#0a0e1a',
        borderWidth: 2
            },
            label: {
        show: true,
        position: 'outside',
        formatter: (params) => `{name|${params.name}}\n{val|${params.value}} {pct|(${params.percent}%)}`,
        rich: {
                    name: { fontSize: 11, color: '#94a3b8', lineHeight: 16 },
                    val: { fontSize: 12, color: '#e2e8f0', fontWeight: 'bold' },
                    pct: { fontSize: 11, color: '#00d4ff' }
        }
            },
            labelLine: {
        show: true,
        length: 8,
        length2: 8,
        minMargin: 5
            },
            data: data || [
        { value: 35, name: '机装', itemStyle: { color: '#00d4ff' } },
        { value: 28, name: '电装', itemStyle: { color: '#7c3aed' } },
        { value: 22, name: '调试', itemStyle: { color: '#00ff88' } },
        { value: 15, name: '发货', itemStyle: { color: '#f59e0b' } }
            ]
    }]
    };

    return <EChart option={option} className="w-full h-full min-h-[250px]" />;
}

export default EChart;
