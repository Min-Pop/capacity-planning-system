/**
 * 项目阶段视图
 * 堆叠柱形图：各阶段项目数随时间变化
 * 筛选：基地、客户、机型、阶段、时间起点、范围、间隔
 */

import { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import { ChartCard } from '../components/ChartCard';
import { ChartRenderer } from '../components/ChartRenderer';
import { calculateStage } from '../../../utils/stageUtils';
import { API_BASE_URL } from '../../../config/api.js';

// const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3004/api';

const STAGES = [
    { key: 'pending_design', label: '待设计' },
    { key: 'design', label: '设计' },
    { key: 'purchase', label: '采购' },
    { key: 'machine', label: '机装' },
    { key: 'elec', label: '电装' },
    { key: 'debug', label: '调试' },
    { key: 'fat', label: 'FAT' },
    { key: 'ship', label: '待出货' }
];

// 机型分类规则
const MACHINE_TYPE_RULES = [
    { name: '超声波', keywords: ['超声波'] },
    { name: '转接片', keywords: ['转接片'] },
    { name: '顶盖焊', keywords: ['顶盖焊'] },
    { name: '密封钉', keywords: ['密封钉'] }
];

function classifyMachineType(processName) {
    if (!processName) return '其他';
    for (const rule of MACHINE_TYPE_RULES) {
        if (rule.keywords.some(k => processName.includes(k))) {
            return rule.name;
        }
    }
    return '其他';
}

// 解析时间范围为天数
function parseTimeRange(timeRange) {
    const map = { '1w': 7, '1m': 30, '3m': 90, '6m': 180, '12m': 365 };
    return map[timeRange] || 30;
}

// 统一生成时间标签和对应统计点日期
function generateTimePoints(timeStart, timeRange, interval) {
    const start = new Date(timeStart);
    const totalDays = parseTimeRange(timeRange);
    const end = new Date(start);
    end.setDate(end.getDate() + totalDays);
    const points = [];

    if (interval === 'week') {
        let current = new Date(start);
        while (current <= end) {
            const pointEnd = new Date(current);
            pointEnd.setDate(pointEnd.getDate() + 6);
            if (pointEnd > end) pointEnd.setTime(end.getTime());
            points.push({
                label: `${current.getMonth() + 1}/${current.getDate()}`,
                date: pointEnd,
                sortKey: current.getFullYear() * 10000 + (current.getMonth() + 1) * 100 + current.getDate()
            });
            current.setDate(current.getDate() + 7);
        }
    } else if (interval === 'half-month') {
        let current = new Date(start);
        while (current <= end) {
            const pointEnd = new Date(current);
            pointEnd.setDate(pointEnd.getDate() + 14);
            if (pointEnd > end) pointEnd.setTime(end.getTime());
            points.push({
                label: `${current.getMonth() + 1}/${current.getDate()}`,
                date: pointEnd,
                sortKey: current.getFullYear() * 10000 + (current.getMonth() + 1) * 100 + current.getDate()
            });
            current.setDate(current.getDate() + 15);
        }
    } else if (interval === 'month') {
        let current = new Date(start.getFullYear(), start.getMonth(), 1);
        while (current <= end) {
            const year = current.getFullYear();
            const month = current.getMonth();
            const lastDay = new Date(year, month + 1, 0);
            const pointEnd = lastDay > end ? end : lastDay;
            points.push({
                label: `${month + 1}月`,
                date: pointEnd,
                sortKey: year * 100 + (month + 1)
            });
            current.setMonth(current.getMonth() + 1);
        }
    } else {
        const dayInterval = parseInt(interval) || 10;
        let current = new Date(start);
        while (current <= end) {
            const pointEnd = new Date(current);
            pointEnd.setDate(pointEnd.getDate() + dayInterval - 1);
            if (pointEnd > end) pointEnd.setTime(end.getTime());
            points.push({
                label: `${current.getMonth() + 1}/${current.getDate()}`,
                date: pointEnd,
                sortKey: current.getFullYear() * 10000 + (current.getMonth() + 1) * 100 + current.getDate()
            });
            current.setDate(current.getDate() + dayInterval);
        }
    }

    return points;
}

export function StageView({ filters, refreshKey }) {
    const [loading, setLoading] = useState(true);
    const [chartData, setChartData] = useState([]);

    useEffect(() => {
        loadData();
    }, [
        filters.base,
        filters.customers,
        filters.machineTypes,
        filters.stages,
        filters.weekNumber,
        filters.timeStart,
        filters.timeRange,
        filters.interval,
        refreshKey
    ]);

    const loadData = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (filters.base && filters.base !== 'all') params.append('base', filters.base);
            if (filters.weekNumber) params.append('weekNumber', filters.weekNumber);
            const projectsRes = await axios.get(`${API_BASE_URL}/projects?${params}`);
            const projects = projectsRes.data?.data || [];

            // 按客户+机型+阶段筛选
            let filtered = projects;
            if (filters.customers?.length > 0) {
                filtered = filtered.filter(p => filters.customers.includes(p.customer));
            }
            if (filters.machineTypes?.length > 0) {
                filtered = filtered.filter(p => {
                    const mt = classifyMachineType(p.process_name);
                    return filters.machineTypes.includes(mt);
                });
            }
            if (filters.stages?.length > 0) {
                filtered = filtered.filter(p => {
                    const stageKey = calculateStage(p);
                    return filters.stages.includes(stageKey);
                });
            }

            const timePoints = generateTimePoints(filters.timeStart, filters.timeRange, filters.interval);

            // 按时间区间统计各阶段项目数
            const data = timePoints.map(point => {
                const row = { period: point.label, _sortKey: point.sortKey };
                STAGES.forEach(s => row[s.key] = 0);

                filtered.forEach(p => {
                    const stageKey = calculateStage(p, point.date);
                    // 阶段筛选同时作用于所有时间点：不在选择范围内的阶段不计入
                    if (stageKey && (!filters.stages?.length || filters.stages.includes(stageKey))) {
                        row[stageKey]++;
                    }
                });
                return row;
            });

            setChartData(data);
        } catch (err) {
            console.error('项目阶段数据加载失败:', err);
        } finally {
            setLoading(false);
        }
    };

    const seriesNames = useMemo(() => {
        const names = {};
        STAGES.forEach(s => names[s.key] = s.label);
        return names;
    }, []);

    return (
        <ChartCard title="各阶段项目数趋势" icon="📈" className="min-h-[500px]">
            <ChartRenderer
                config={{
                    chartType: 'stackBar',
                    dimensions: ['period'],
                    seriesKeys: STAGES.map(s => s.key),
                    seriesNames
                }}
                data={chartData}
                loading={loading}
            />
        </ChartCard>
    );
}

export default StageView;
