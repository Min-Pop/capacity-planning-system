/**
 * 项目人力视图
 * 组合图：柱形(需求人力) + 折线(现有人力)
 * 筛选：基地、客户、机型、阶段、时间起点、范围、间隔
 */

import { useEffect, useState } from 'react';
import axios from 'axios';
import { ChartCard } from '../components/ChartCard';
import { ChartRenderer } from '../components/ChartRenderer';
import { calculateStage } from '../../../utils/stageUtils';
import { API_BASE_URL } from '../../../config/api.js';

// const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3004/api';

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

export function ManpowerView({ filters, refreshKey }) {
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
            // 1. 获取项目数据用于筛选
            const params = new URLSearchParams();
            if (filters.base && filters.base !== 'all') params.append('base', filters.base);
            if (filters.weekNumber) params.append('weekNumber', filters.weekNumber);
            const projectsRes = await axios.get(`${API_BASE_URL}/projects?${params}`);
            const projects = projectsRes.data?.data || [];

            // 2. 按客户+机型+阶段筛选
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

            // 3. 获取人力配置
            const currentMonth = new Date().toISOString().slice(0, 7);
            let manpowerConfigs = [];
            try {
                const mpRes = await axios.get(`${API_BASE_URL}/manpower?base=${filters.base !== 'all' ? filters.base : 'all'}&month=${currentMonth}`);
                const rawData = mpRes.data?.data;
                manpowerConfigs = Array.isArray(rawData) ? rawData : (rawData ? [rawData] : []);
            } catch {
                // 后端无数据
            }

            const timePoints = generateTimePoints(filters.timeStart, filters.timeRange, filters.interval);

            // 4. 按时间区间聚合人力数据
            const data = timePoints.map((point) => {
                const labelDate = point.date;

                // 统计该日期在厂的设备数（用于估算人力需求）
                let inFactoryCount = 0;
                filtered.forEach(p => {
                    const start = p.machine_install_start ? new Date(p.machine_install_start) : null;
                    const end = p.ship_plan_date ? new Date(p.ship_plan_date) : null;
                    if (start && end && labelDate >= start && labelDate <= end) {
                        inFactoryCount += (p.quantity || 1);
                    }
                });

                const demand = Math.round(inFactoryCount * 0.5);
                const m = labelDate.getMonth() + 1;

                const monthConfigs = manpowerConfigs.filter(c => {
                    const cfgMonth = c.month ? (parseInt(c.month.split('-')[1]) || m) : m;
                    return cfgMonth === m;
                });

                const available = monthConfigs.reduce((s, c) => s + (c.available || c.current || 0), 0) || 200;

                return { period: point.label, demand, available, _sortKey: point.sortKey };
            }).reverse();

            setChartData(data);
        } catch (err) {
            console.error('人力数据加载失败:', err);
            const timePoints = generateTimePoints(filters.timeStart, filters.timeRange, filters.interval);
            setChartData(timePoints.map(p => ({ period: p.label, demand: 0, available: 0, _sortKey: p.sortKey })));
        } finally {
            setLoading(false);
        }
    };

    return (
        <ChartCard title="人力需求 vs 可用趋势" icon="👷" className="min-h-[500px]">
            <ChartRenderer
                config={{
                    chartType: 'combo',
                    dimensions: ['period'],
                    measures: ['demand', 'available'],
                    barName: '需求人力',
                    lineName: '现有人力'
                }}
                data={chartData}
                loading={loading}
            />
        </ChartCard>
    );
}

export default ManpowerView;
