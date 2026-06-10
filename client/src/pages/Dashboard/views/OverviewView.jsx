/**
 * 总览视图
 * 筛选逻辑：
 * - 基地/客户/机型/阶段：影响所有图表（饼图 + 组合图）
 * - 时间范围/间隔/起点：仅影响横轴为时间的组合图（场地、人力）
 * - 饼图（客户占比、阶段占比）始终按最新导入数据计算
 */

import { useEffect, useState, useMemo } from 'react';
import { apiClient } from '../../../config/api';
import { useAuthStore } from '../../../stores/auth';
import { ChartCard } from '../components/ChartCard';
import { ChartRenderer } from '../components/ChartRenderer';
import { calculateStage } from '../../../utils/stageUtils';


const STAGE_CARDS = [
    { key: 'pending_design', label: '待设计', color: 'text-[#94a3b8]', bg: 'from-[rgba(100,116,139,0.15)] to-[rgba(100,116,139,0.05)]', border: 'border-[rgba(100,116,139,0.3)]' },
    { key: 'design', label: '设计中', color: 'text-[#7c3aed]', bg: 'from-[rgba(124,58,237,0.15)] to-[rgba(124,58,237,0.05)]', border: 'border-[rgba(124,58,237,0.3)]' },
    { key: 'purchase', label: '采购中', color: 'text-[#f59e0b]', bg: 'from-[rgba(245,158,11,0.15)] to-[rgba(245,158,11,0.05)]', border: 'border-[rgba(245,158,11,0.3)]' },
    { key: 'machine', label: '机装中', color: 'text-[#00d4ff]', bg: 'from-[rgba(0,212,255,0.15)] to-[rgba(0,212,255,0.05)]', border: 'border-[rgba(0,212,255,0.3)]' },
    { key: 'elec', label: '电装中', color: 'text-[#8b5cf6]', bg: 'from-[rgba(139,92,246,0.15)] to-[rgba(139,92,246,0.05)]', border: 'border-[rgba(139,92,246,0.3)]' },
    { key: 'debug', label: '调试中', color: 'text-[#00ff88]', bg: 'from-[rgba(0,255,136,0.15)] to-[rgba(0,255,136,0.05)]', border: 'border-[rgba(0,255,136,0.3)]' },
    { key: 'fat', label: 'FAT中', color: 'text-[#ff3366]', bg: 'from-[rgba(255,51,102,0.15)] to-[rgba(255,51,102,0.05)]', border: 'border-[rgba(255,51,102,0.3)]' },
    { key: 'packing', label: '打包中', color: 'text-[#f97316]', bg: 'from-[rgba(249,115,22,0.15)] to-[rgba(249,115,22,0.05)]', border: 'border-[rgba(249,115,22,0.3)]' },
    { key: 'ship', label: '待出货', color: 'text-[#64748b]', bg: 'from-[rgba(100,116,139,0.15)] to-[rgba(100,116,139,0.05)]', border: 'border-[rgba(100,116,139,0.3)]' },
    { key: 'done', label: '已出货', color: 'text-[#475569]', bg: 'from-[rgba(71,85,105,0.15)] to-[rgba(71,85,105,0.05)]', border: 'border-[rgba(71,85,105,0.3)]' }
];

// 机型分类规则（与 machineTypes 表对应）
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
        const startYear = start.getFullYear();
        while (current <= end) {
            const year = current.getFullYear();
            const month = current.getMonth();
            const lastDay = new Date(year, month + 1, 0);
            const pointEnd = lastDay > end ? end : lastDay;
            // 跨年时显示年份，避免重复
            const label = year === startYear ? `${month + 1}月` : `${year}年${month + 1}月`;
            points.push({
                label,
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

// 将时间轴标签解析为 Date（支持 '1月' / '2027年1月' / '4/24' 等格式）
function parseLabelDate(label) {
    if (!label) return null;
    // 格式：2027年1月
    const yearMonthMatch = String(label).match(/(\d{4})年(\d{1,2})月/);
    if (yearMonthMatch) {
        return new Date(parseInt(yearMonthMatch[1]), parseInt(yearMonthMatch[2]) - 1, 15);
    }
    // 格式：1月
    const monthMatch = String(label).match(/(\d{1,2})月/);
    if (monthMatch) {
        return new Date(new Date().getFullYear(), parseInt(monthMatch[1]) - 1, 15);
    }
    // 格式：4/24
    const [m, d] = String(label).split('/').map(Number);
    if (!isNaN(m) && m >= 1 && m <= 12) {
        return new Date(new Date().getFullYear(), m - 1, isNaN(d) ? 1 : d);
    }
    return null;
}

// 统一阶段计算从 '../../../utils/stageUtils' 导入

export function OverviewView({ filters, refreshKey }) {
    const [loading, setLoading] = useState(true);
    const [stageStats, setStageStats] = useState({});
    const [customerData, setCustomerData] = useState([]);
    const [stagePieData, setStagePieData] = useState([]);
    const [machineData, setMachineData] = useState([]);
    const [spaceData, setSpaceData] = useState([]);
    const [manpowerData, setManpowerData] = useState([]);
    const { hasHydrated } = useAuthStore();

    useEffect(() => {
        if (!hasHydrated) return;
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
        refreshKey,
        hasHydrated
    ]);

    const loadData = async () => {
        setLoading(true);
        try {
            // 1. 获取所有项目数据
            const params = new URLSearchParams();
            if (filters.base && filters.base !== 'all') params.append('base', filters.base);
            if (filters.weekNumber) params.append('weekNumber', filters.weekNumber);
            const projectsRes = await apiClient.get(`/projects?${params}`);
            const allProjects = projectsRes.data?.data || [];

            // 2. 按客户+机型+阶段筛选
            let filtered = allProjects;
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
                const today = new Date();
                filtered = filtered.filter(p => {
                    const stageKey = calculateStage(p, today);
                    return filters.stages.includes(stageKey);
                });
            }

            // 3. 阶段统计卡片（基于筛选后的数据）
            const stats = {};
            STAGE_CARDS.forEach(s => stats[s.key] = 0);
            const today = new Date();
            filtered.forEach(p => {
                const stageKey = calculateStage(p, today);
                if (stats[stageKey] !== undefined) stats[stageKey]++;
            });
            setStageStats(stats);

            // 4. 客户占比饼图（基于筛选后的数据，不按时间筛选）
            const customerMap = {};
            filtered.forEach(p => {
                const c = p.customer || '未知客户';
                customerMap[c] = (customerMap[c] || 0) + 1;
            });
            setCustomerData(Object.entries(customerMap).map(([name, value]) => ({ customer: name, quantity: value })));

            // 5. 阶段占比饼图（基于筛选后的数据，不按时间筛选）
            const pieStats = { pending_design: 0, design: 0, purchase: 0, machine: 0, elec: 0, debug: 0, fat: 0, packing: 0, ship: 0, done: 0 };
            filtered.forEach(p => {
                const stageKey = calculateStage(p, today);
                if (pieStats[stageKey] !== undefined) pieStats[stageKey]++;
            });
            setStagePieData([
                { stage: '待设计', quantity: pieStats.pending_design },
                { stage: '设计中', quantity: pieStats.design },
                { stage: '采购中', quantity: pieStats.purchase },
                { stage: '机装中', quantity: pieStats.machine },
                { stage: '电装中', quantity: pieStats.elec },
                { stage: '调试中', quantity: pieStats.debug },
                { stage: 'FAT中', quantity: pieStats.fat },
                { stage: '打包中', quantity: pieStats.packing },
                { stage: '待出货', quantity: pieStats.ship },
                { stage: '已出货', quantity: pieStats.done }
            ].filter(d => d.quantity > 0));

            // 6. 机型分布数据
            const machineMap = {};
            filtered.forEach(p => {
                const mt = classifyMachineType(p.process_name);
                machineMap[mt] = (machineMap[mt] || 0) + 1;
            });
            setMachineData(Object.entries(machineMap).map(([name, value]) => ({ machineType: name, quantity: value })));

            // 7. 场地组合图（受时间筛选影响）
            await loadSpaceData(filtered);

            // 8. 人力组合图（受时间筛选影响）
            await loadManpowerData(filtered);

        } catch (err) {
            console.error('总览数据加载失败:', err);
        } finally {
            setLoading(false);
        }
    };

    const loadSpaceData = async (filteredProjects) => {
        try {
            const timePoints = generateTimePoints(filters.timeStart, filters.timeRange, filters.interval);

            const data = timePoints.map(point => {
                const labelDate = point.date;

                let inFactoryCount = 0;
                filteredProjects.forEach(p => {
                    const start = p.machine_install_start ? new Date(p.machine_install_start) : null;
                    const end = p.ship_plan_date ? new Date(p.ship_plan_date) : null;
                    if (start && end && labelDate >= start && labelDate <= end) {
                        inFactoryCount += (p.quantity || 1);
                    }
                });

                const spacePerUnit = 180;
                const demand = inFactoryCount * spacePerUnit;
                const available = 50000;

                return { period: point.label, demand, available, _sortKey: point.sortKey };
            });

            setSpaceData(data);
        } catch (err) {
            console.error('场地数据加载失败:', err);
            setSpaceData([]);
        }
    };

    const loadManpowerData = async (filteredProjects) => {
        try {
            const timePoints = generateTimePoints(filters.timeStart, filters.timeRange, filters.interval);

            let manpowerConfigs = [];
            try {
                const currentMonth = new Date().toISOString().slice(0, 7);
                const mpRes = await apiClient.get(`/manpower?base=${filters.base !== 'all' ? filters.base : 'all'}&month=${currentMonth}`);
                const raw = mpRes.data?.data;
                manpowerConfigs = Array.isArray(raw) ? raw : (raw ? [raw] : []);
            } catch {
                // 后端无数据，使用项目数据估算
            }

            const data = timePoints.map(point => {
                const labelDate = point.date;

                let inFactoryCount = 0;
                filteredProjects.forEach(p => {
                    const start = p.machine_install_start ? new Date(p.machine_install_start) : null;
                    const end = p.ship_plan_date ? new Date(p.ship_plan_date) : null;
                    if (start && end && labelDate >= start && labelDate <= end) {
                        inFactoryCount += (p.quantity || 1);
                    }
                });

                const demand = Math.round(inFactoryCount * 0.5);
                const m = labelDate.getMonth() + 1;

                const monthConfig = manpowerConfigs.find(c => {
                    const cfgMonth = c.month ? (parseInt(c.month.split('-')[1]) || m) : m;
                    return cfgMonth === m;
                });
                const available = monthConfig?.available || monthConfig?.current || monthConfig?.personnel?.total || 200;

                return { period: point.label, demand, available, _sortKey: point.sortKey };
            });

            setManpowerData(data);
        } catch (err) {
            console.error('人力数据加载失败:', err);
            setManpowerData([]);
        }
    };

    return (
        <div className="space-y-4">
            {/* 阶段统计卡片 */}
            <div className="grid grid-cols-5 gap-3">
                {STAGE_CARDS.map(card => (
                    <div
                        key={card.key}
                        className={`glass-card rounded-xl p-4 border ${card.border} bg-gradient-to-br ${card.bg}`}
                    >
                        <div className="text-xs text-[#94a3b8] mb-1">{card.label}</div>
                        <div className={`text-2xl font-bold ${card.color}`}>
                            {loading ? '-' : (stageStats[card.key] || 0)}
                        </div>
                    </div>
                ))}
            </div>

            {/* 四宫格图表 */}
            <div className="grid grid-cols-2 gap-4 auto-rows-[380px]">
                <ChartCard title="各项目客户占比" icon="🥧">
                    <ChartRenderer
                        config={{ chartType: 'pie', dimensions: ['customer'], measures: ['quantity'] }}
                        data={customerData}
                        loading={loading}
                    />
                </ChartCard>

                <ChartCard title="现有项目阶段占比" icon="📊">
                    <ChartRenderer
                        config={{ chartType: 'pie', dimensions: ['stage'], measures: ['quantity'] }}
                        data={stagePieData}
                        loading={loading}
                    />
                </ChartCard>

                <ChartCard title="场地需求 vs 可用容量" icon="🏭">
                    <ChartRenderer
                        config={{
                            chartType: 'combo',
                            dimensions: ['period'],
                            measures: ['demand', 'available'],
                            barName: '需求空间',
                            lineName: '可用容量'
                        }}
                        data={spaceData}
                        loading={loading}
                    />
                </ChartCard>

                <ChartCard title="人力需求 vs 现有人力" icon="👷">
                    <ChartRenderer
                        config={{
                            chartType: 'combo',
                            dimensions: ['period'],
                            measures: ['demand', 'available'],
                            barName: '需求人力',
                            lineName: '现有人力'
                        }}
                        data={manpowerData}
                        loading={loading}
                    />
                </ChartCard>
            </div>
        </div>
    );
}

export default OverviewView;
