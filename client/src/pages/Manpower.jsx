import { useEffect, useState, useMemo } from 'react';
import { apiClient } from '../config/api';
import { Card, Button, Select, Input, StatCard } from '../components/ui/Card';
import { EChart } from '../components/charts/EChart';
import { useManpowerAnalysis } from './Dashboard/hooks/useDashboardData';
import { useAuthStore } from '../stores/auth';
import { ManpowerCoefficientTable } from './ManpowerCoefficientTable';


const BASE_OPTIONS = [
    { value: 'all', label: '全局总览' },
    { value: 'huizhou', label: '惠州' },
    { value: 'liyang', label: '溧阳' },
    { value: 'huizhou8', label: '惠州8仓' },
    { value: 'huizhou11', label: '惠州11仓' },
    { value: 'huizhou12', label: '惠州12仓' },
    { value: 'external', label: '外包' }
];

const GRANULARITY_OPTIONS = [
    { value: 'day', label: '按天' },
    { value: 'week', label: '按周' },
    { value: 'month', label: '按月' }
];

const STAGE_LABELS = {
    design: '设计',
    purchase: '采购',
    machine: '机装',
    elec: '电装',
    debug: '调试'
};

const STAGE_COLORS = {
    design: '#00d4ff',
    purchase: '#7c3aed',
    machine: '#00ff88',
    elec: '#f59e0b',
    debug: '#ff3366'
};

const PERSONNEL_KEYS = [
    { key: 'design_engineer', label: '设计工程师', stage: 'design' },
    { key: 'purchase_engineer', label: '采购工程师', stage: 'purchase' },
    { key: 'machine_installer', label: '机装工', stage: 'machine' },
    { key: 'elec_installer', label: '电装工', stage: 'elec' },
    { key: 'debugger', label: '调试工', stage: 'debug' }
];

const MANPOWER_STAGES = PERSONNEL_KEYS.map(item => ({
    key: item.stage,
    label: STAGE_LABELS[item.stage],
    personnelKey: item.key,
    personnelLabel: item.label,
    color: STAGE_COLORS[item.stage]
}));

function getCurrentMonth() {
    return new Date().toISOString().slice(0, 7);
}

function formatValue(value) {
    const num = Number(value || 0);
    return Number.isInteger(num) ? String(num) : num.toFixed(1);
}

/**
 * 构建人力负荷 combo 图配置
 * 堆叠柱状图展示各阶段每日需求 + 折线展示可用配置
 */
function buildManpowerChartOption(timeSeriesData, available, granularity, visibleStages) {
    if (!timeSeriesData?.length) return null;

    const dates = timeSeriesData.map(d => d.date);
    const stages = visibleStages?.length ? visibleStages : ['design', 'purchase', 'machine', 'elec', 'debug'];

    // 每个阶段的 bar series（堆叠）
    const stageSeries = stages.map(stage => ({
        name: STAGE_LABELS[stage],
        type: 'bar',
        stack: 'demand',
        data: timeSeriesData.map(d => Math.round((d.demand[stage] || 0) * 10) / 10),
        itemStyle: { color: STAGE_COLORS[stage] },
        barMaxWidth: granularity === 'day' ? 12 : 24,
        label: {
            show: true,
            position: 'top',
            distance: 4,
            color: '#e2e8f0',
            fontSize: 10,
            textBorderColor: '#020617',
            textBorderWidth: 2,
            formatter: ({ value }) => {
                const num = Number(value || 0);
                if (num <= 0) return '';
                return Number.isInteger(num) ? String(num) : num.toFixed(1);
            }
        }
    }));

    // 每个阶段可用配置的 line series（虚线）
    const availableSeries = stages.map(stage => ({
        name: `${STAGE_LABELS[stage]}配置`,
        type: 'line',
        data: Array(dates.length).fill(available[stage] || 0),
        lineStyle: { color: STAGE_COLORS[stage], width: 1, type: 'dashed', opacity: 0.6 },
        symbol: 'none',
        silent: true,
        tooltip: { show: false }
    }));

    const interval = dates.length > 20 ? Math.floor(dates.length / 12) : 0;

    return {
        tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            formatter: (params) => {
                const date = params[0]?.axisValue;
                let html = `<div style="font-weight:bold;margin-bottom:4px">${date}</div>`;
                const demandItems = params.filter(p => stages.includes(
                    Object.keys(STAGE_LABELS).find(k => STAGE_LABELS[k] === p.seriesName)
                ));
                demandItems.forEach(p => {
                    html += `<div style="display:flex;justify-content:space-between;gap:12px">
                        <span>${p.marker} ${p.seriesName}</span>
                        <span style="font-weight:bold">${p.value}人</span>
                    </div>`;
                });
                // 计算当日总需求
                const total = demandItems.reduce((s, p) => s + (p.value || 0), 0);
                const totalAvail = stages.reduce((s, st) => s + (available[st] || 0), 0);
                const status = total > totalAvail ? '<span style="color:#ff3366">超负荷</span>' : '<span style="color:#00ff88">正常</span>';
                html += `<div style="margin-top:4px;border-top:1px solid rgba(255,255,255,0.1);padding-top:4px">
                    总需求: <b>${Math.round(total * 10) / 10}</b> / ${totalAvail}人 ${status}
                </div>`;
                return html;
            }
        },
        legend: {
            data: stages.map(s => STAGE_LABELS[s]),
            top: 0,
            textStyle: { color: '#94a3b8', fontSize: 11 },
            itemWidth: 12,
            itemHeight: 8
        },
        grid: {
            left: '3%',
            right: '4%',
            bottom: granularity === 'day' ? '15%' : '8%',
            top: '15%',
            containLabel: true
        },
        xAxis: {
            type: 'category',
            data: dates,
            axisLabel: {
                color: '#64748b',
                fontSize: 10,
                rotate: granularity === 'day' ? 30 : 0,
                interval
            },
            axisLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.2)' } }
        },
        yAxis: {
            type: 'value',
            name: '人数',
            nameTextStyle: { color: '#64748b', fontSize: 11 },
            axisLabel: { color: '#64748b', fontSize: 10 },
            splitLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.08)' } }
        },
        series: [...stageSeries, ...availableSeries]
    };
}

export function Manpower() {
    const { user, hasHydrated } = useAuthStore();
    const canEdit = user?.role === 'admin' || user?.role === 'manager';

    const [base, setBase] = useState('all');
    const [month, setMonth] = useState(getCurrentMonth());
    const [granularity, setGranularity] = useState('day');
    const [refreshTick, setRefreshTick] = useState(0);
    const [isEditing, setIsEditing] = useState(false);
    const [configLoading, setConfigLoading] = useState(false);
    const [configData, setConfigData] = useState(null);
    const [allConfigs, setAllConfigs] = useState([]);
    const [saveStatus, setSaveStatus] = useState(null);
    const [activeStage, setActiveStage] = useState('machine');
    const [configDrawerOpen, setConfigDrawerOpen] = useState(false);

    const { data, loading, error } = useManpowerAnalysis({
        base,
        month,
        granularity,
        refreshTick
    });

    // 获取人力配置
    useEffect(() => {
        if (!hasHydrated) return;

        if (base === 'all') {
            setConfigData(null);
            // 查询所有父级基地配置（汇总显示）
            const fetchAll = async () => {
                setConfigLoading(true);
                try {
                    // 父级基地列表
                    const parentBases = ['huizhou', 'liyang', 'external'];
                    const results = await Promise.all(
                        parentBases.map(async (b) => {
                            try {
                                const res = await apiClient.get(`/manpower?base=${b}&month=${month}`);
                                return { base: b, data: res.data.data || null };
                            } catch {
                                return { base: b, data: null };
                            }
                        })
                    );
                    setAllConfigs(results.filter(r => r.data));
                } catch {
                    setAllConfigs([]);
                } finally {
                    setConfigLoading(false);
                }
            };
            fetchAll();
            return;
        }

        const fetchConfig = async () => {
            setConfigLoading(true);
            try {
                const res = await apiClient.get(`/manpower?base=${base}&month=${month}`);
                setConfigData(res.data.data || null);
            } catch (e) {
                setConfigData(null);
            } finally {
                setConfigLoading(false);
            }
        };
        fetchConfig();
    }, [base, month, refreshTick, hasHydrated]);

    const summary = data?.summary || {};
    const gaps = data?.gaps || [];
    const peak = data?.peak || {};
    const overloadDays = data?.overloadDays || 0;
    const isOverload = data?.status === 'overload';

    // 编辑表单状态
    const [editForm, setEditForm] = useState({
        personnel: {},
        notes: ''
    });

    useEffect(() => {
        if (configData) {
            setEditForm({
                personnel: { ...(configData.personnel || {}) },
                notes: configData.notes || ''
            });
        } else {
            setEditForm({ personnel: {}, notes: '' });
        }
    }, [configData, isEditing]);

    const handleSave = async () => {
        if (base === 'all') return;
        setSaveStatus('saving');
        try {
            await apiClient.put('/manpower', {
                base,
                month,
                personnel: editForm.personnel,
                notes: editForm.notes
            });
            setSaveStatus('success');
            setIsEditing(false);
            setConfigDrawerOpen(false);
            setRefreshTick(prev => prev + 1);
            setTimeout(() => setSaveStatus(null), 2000);
        } catch (e) {
            setSaveStatus('error');
            setTimeout(() => setSaveStatus(null), 3000);
        }
    };

    const totalConfig = base === 'all'
        ? allConfigs.reduce((total, { data: cfg }) => total + PERSONNEL_KEYS.reduce(
            (sum, k) => sum + Number(cfg?.personnel?.[k.key] || 0),
            0
        ), 0)
        : PERSONNEL_KEYS.reduce(
            (sum, k) => sum + Number(configData?.personnel?.[k.key] || editForm.personnel?.[k.key] || 0),
            0
        );
    const totalMaxDemand = Object.values(summary).reduce((s, v) => s + (v?.max || 0), 0);
    const activeStageConfig = MANPOWER_STAGES.find(stage => stage.key === activeStage) || MANPOWER_STAGES[0];

    // 图表配置
    const chartOption = useMemo(() => {
        if (!data?.timeSeriesData) return null;
        return buildManpowerChartOption(data.timeSeriesData, data.available || {}, granularity, [activeStage]);
    }, [data, granularity, activeStage]);

    return (
        <div className="space-y-6">
            {/* 标题栏 */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gradient">👥 人力规划</h1>
                    <p className="text-sm text-[#64748b] mt-1">按基地、月份和时间维度查看阶段需求、人力负荷与缺口</p>
                </div>
                <div className="flex items-center gap-2">
                    {canEdit && base !== 'all' && (
                        <Button variant="primary" onClick={() => { setConfigDrawerOpen(true); setIsEditing(true); }}>
                            阶段配置
                        </Button>
                    )}
                    <Button onClick={() => setRefreshTick(prev => prev + 1)}>
                        🔄 刷新
                    </Button>
                </div>
            </div>

            {/* 筛选栏 */}
            <Card glow>
                <div className="flex flex-wrap gap-4 items-end">
                    <div className="w-44">
                        <label className="block text-sm text-[#94a3b8] mb-2 font-medium">范围</label>
                        <Select value={base} onChange={(e) => { setBase(e.target.value); setIsEditing(false); setConfigDrawerOpen(false); }}>
                            {BASE_OPTIONS.map(option => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </Select>
                    </div>

                    <div className="w-44">
                        <label className="block text-sm text-[#94a3b8] mb-2 font-medium">月份</label>
                        <Input type="month" value={month} onChange={(e) => { setMonth(e.target.value); setIsEditing(false); setConfigDrawerOpen(false); }} />
                    </div>

                    <div className="w-44">
                        <label className="block text-sm text-[#94a3b8] mb-2 font-medium">统计维度</label>
                        <Select value={granularity} onChange={(e) => setGranularity(e.target.value)}>
                            {GRANULARITY_OPTIONS.map(option => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </Select>
                    </div>
                </div>
            </Card>

            {/* 保存状态提示 */}
            {saveStatus === 'success' && (
                <Card variant="success">
                    <div className="text-sm text-[#00ff88]">✅ 配置保存成功</div>
                </Card>
            )}
            {saveStatus === 'error' && (
                <Card variant="danger">
                    <div className="text-sm text-[#ff3366]">❌ 保存失败，请重试</div>
                </Card>
            )}

            {/* 错误提示 */}
            {error && (
                <Card variant="danger">
                    <div className="text-sm text-[#ff3366]">加载失败：{error}</div>
                </Card>
            )}

            {/* 统计卡片 */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                <StatCard
                    title="峰值总需求"
                    value={loading ? '...' : formatValue(totalMaxDemand)}
                    icon="📌"
                    variant="blue"
                    subValue={peak.date ? `峰值出现在 ${peak.date}` : '按当前项目阶段测算'}
                />
                <StatCard
                    title="当前配置"
                    value={loading || configLoading ? '...' : formatValue(totalConfig)}
                    icon="🧩"
                    variant="purple"
                    subValue={base === 'all' ? '请选择具体基地查看' : `${BASE_OPTIONS.find(o => o.value === base)?.label} 配置`}
                />
                <StatCard
                    title="超负荷天数"
                    value={loading ? '...' : overloadDays}
                    icon="⚠️"
                    variant={overloadDays > 0 ? 'yellow' : 'green'}
                    subValue={gaps.length > 0 ? `${gaps.length} 个阶段超负荷` : '所有阶段正常'}
                />
                <StatCard
                    title="负荷状态"
                    value={loading ? '...' : (isOverload ? '过载' : '正常')}
                    icon={isOverload ? '🔥' : '✅'}
                    variant={isOverload ? 'red' : 'green'}
                    subValue={month}
                />
            </div>

            {/* 图表 + 配置 */}
            {/* MANPOWER_STAGE_SUMMARY */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
                {MANPOWER_STAGES.map(stage => {
                    const info = summary[stage.key] || {};
                    const availableCount = Number(configData?.personnel?.[stage.personnelKey] ?? editForm.personnel?.[stage.personnelKey] ?? info.available ?? 0);
                    const loadRate = Number(info.loadRate || 0);
                    const isActive = activeStage === stage.key;
                    const isOver = loadRate > 100;

                    return (
                        <button
                            key={stage.key}
                            type="button"
                            onClick={() => setActiveStage(stage.key)}
                            className={`text-left rounded-lg border p-4 transition-colors ${isActive ? 'border-[#00d4ff] bg-[rgba(0,212,255,0.10)]' : 'border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] hover:border-[rgba(0,212,255,0.35)]'}`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="flex items-center gap-2 text-sm font-semibold text-white">
                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: stage.color }} />
                                    {stage.label}
                                </span>
                                <span className={`text-xs ${isOver ? 'text-[#ff3366]' : 'text-[#00ff88]'}`}>{loadRate}%</span>
                            </div>
                            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                                <div>
                                    <div className="text-[#64748b]">峰值</div>
                                    <div className="text-[#e2e8f0] font-medium">{formatValue(info.max)}</div>
                                </div>
                                <div>
                                    <div className="text-[#64748b]">配置</div>
                                    <div className="text-[#e2e8f0] font-medium">{formatValue(availableCount)}</div>
                                </div>
                                <div>
                                    <div className="text-[#64748b]">平均</div>
                                    <div className="text-[#e2e8f0] font-medium">{formatValue(info.avg)}</div>
                                </div>
                                <div>
                                    <div className="text-[#64748b]">超载</div>
                                    <div className={isOver ? 'text-[#ff3366] font-medium' : 'text-[#94a3b8]'}>{info.overloadDays || 0}天</div>
                                </div>
                            </div>
                            {canEdit && base !== 'all' && (
                                <span
                                    className="mt-3 inline-flex text-xs text-[#00d4ff]"
                                    onClick={(event) => { event.stopPropagation(); setActiveStage(stage.key); setConfigDrawerOpen(true); setIsEditing(true); }}
                                >
                                    配置
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                {/* 左侧：负荷趋势图 */}
                <div className="xl:col-span-2">
                    <Card title={`${activeStageConfig.label}负荷趋势 (${GRANULARITY_OPTIONS.find(g => g.value === granularity)?.label})`} icon="📊" glow>
                        {loading ? (
                            <div className="text-[#64748b] py-10 text-center">加载中...</div>
                        ) : !chartOption ? (
                            <div className="text-[#64748b] py-10 text-center">暂无负荷数据</div>
                        ) : (
                            <div className="h-[360px]">
                                <EChart option={chartOption} className="w-full h-full" />
                            </div>
                        )}
                    </Card>
                </div>

                {/* 右侧：配置详情 */}
                <div>
                    <Card title={isEditing && base !== 'all' ? '编辑人力配置' : '人力配置详情'} icon={isEditing ? '✏️' : '🧾'} glow>
                        {configLoading ? (
                            <div className="text-[#64748b] py-10 text-center">加载中...</div>
                        ) : base === 'all' ? (
                            <div className="space-y-4">
                                <div className="text-xs text-[#94a3b8]">全局总览模式下显示各基地配置（只读）</div>
                                {allConfigs.length === 0 ? (
                                    <div className="text-[#64748b] py-6 text-center text-sm">暂无基地配置数据</div>
                                ) : (
                                    allConfigs.map(({ base: b, data: cfg }) => (
                                        <div key={b} className="rounded-xl border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-3">
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="text-white font-medium">{BASE_OPTIONS.find(o => o.value === b)?.label || b}</div>
                                                <Button variant="secondary" size="sm" onClick={() => { setBase(b); setIsEditing(false); }}>
                                                    切换
                                                </Button>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2 text-xs">
                                                {PERSONNEL_KEYS.map(({ key, label }) => (
                                                    <div key={key} className="flex justify-between">
                                                        <span className="text-[#64748b]">{label}</span>
                                                        <span className="text-[#00d4ff]">{formatValue(cfg?.personnel?.[key] || 0)}人</span>
                                                    </div>
                                                ))}
                                            </div>
                                            {b === 'huizhou' && (
                                                <div className="text-xs text-[#64748b] mt-1">
                                                    含惠州8仓、惠州11仓、惠州12仓
                                                </div>
                                            )}
                                            {cfg?.notes && <div className="text-xs text-[#64748b] mt-1">{cfg.notes}</div>}
                                        </div>
                                    ))
                                )}
                                {canEdit && (
                                    <div className="text-xs text-[#94a3b8] pt-1">
                                        点击上方"切换"按钮进入具体基地，即可编辑配置。
                                    </div>
                                )}
                            </div>
                        ) : isEditing ? (
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    {PERSONNEL_KEYS.map(({ key, label }) => (
                                        <div key={key}>
                                            <label className="block text-xs text-[#94a3b8] mb-1">{label}</label>
                                            <Input
                                                type="number"
                                                min={0}
                                                value={editForm.personnel[key] ?? 0}
                                                onChange={(e) => setEditForm(prev => ({
                                                    ...prev,
                                                    personnel: { ...prev.personnel, [key]: Number(e.target.value) }
                                                }))}
                                            />
                                        </div>
                                    ))}
                                </div>
                                <div>
                                    <label className="block text-xs text-[#94a3b8] mb-1">备注</label>
                                    <Input
                                        value={editForm.notes}
                                        onChange={(e) => setEditForm(prev => ({ ...prev, notes: e.target.value }))}
                                        placeholder="配置说明"
                                    />
                                </div>
                                <div className="flex justify-end gap-2 pt-2">
                                    <Button variant="secondary" onClick={() => setIsEditing(false)}>取消</Button>
                                    <Button onClick={handleSave} disabled={saveStatus === 'saving'}>
                                        {saveStatus === 'saving' ? '保存中...' : '💾 保存配置'}
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {PERSONNEL_KEYS.map(({ key, label, stage }) => {
                                    const cfg = configData?.personnel?.[key] || 0;
                                    const sum = summary[stage];
                                    const loadRate = sum?.loadRate || 0;
                                    const isOver = loadRate > 100;
                                    return (
                                        <div key={key} className="rounded-xl border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-3">
                                            <div className="flex items-center justify-between gap-3">
                                                <div className="text-white font-medium">{label}</div>
                                                <div className="text-right">
                                                    <div className={`font-bold ${isOver ? 'text-[#ff3366]' : 'text-[#00d4ff]'}`}>
                                                        {formatValue(cfg)}
                                                    </div>
                                                    <div className="text-xs text-[#64748b]">人</div>
                                                </div>
                                            </div>
                                            {sum && (
                                                <div className="flex justify-between text-xs mt-1">
                                                    <span className="text-[#64748b]">峰值需求 {formatValue(sum.max)}人</span>
                                                    <span className={isOver ? 'text-[#ff3366]' : 'text-[#00ff88]'}>
                                                        负荷率 {loadRate}%
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                                {configData?.notes && (
                                    <div className="text-xs text-[#94a3b8] pt-1">备注：{configData.notes}</div>
                                )}
                                {!configData && (
                                    <div className="text-xs text-[#64748b] pt-1">当前没有保存的配置，将使用默认配置进行负荷计算。</div>
                                )}
                            </div>
                        )}
                    </Card>
                </div>
            </div>

            {/* 阶段负荷明细表格 */}
            <Card title="阶段负荷明细" icon="📋" glow>
                {loading ? (
                    <div className="text-[#64748b] py-10 text-center">加载中...</div>
                ) : Object.keys(summary).length === 0 ? (
                    <div className="text-[#64748b] py-10 text-center">暂无负荷数据</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="tech-table">
                            <thead className="sticky top-0 z-10">
                                <tr>
                                    <th>阶段</th>
                                    <th className="text-right">平均需求(人/天)</th>
                                    <th className="text-right">峰值需求(人/天)</th>
                                    <th className="text-right">可用配置</th>
                                    <th className="text-right">负荷率</th>
                                    <th className="text-right">超负荷天数</th>
                                    <th>状态</th>
                                </tr>
                            </thead>
                            <tbody>
                                {Object.entries(summary).map(([stage, info]) => (
                                    <tr key={stage}>
                                        <td>
                                            <span className="inline-flex items-center gap-2">
                                                <span
                                                    className="w-2 h-2 rounded-full"
                                                    style={{ backgroundColor: STAGE_COLORS[stage] }}
                                                />
                                                {STAGE_LABELS[stage] || stage}
                                            </span>
                                        </td>
                                        <td className="text-right">{formatValue(info.avg)}</td>
                                        <td className="text-right">{formatValue(info.max)}</td>
                                        <td className="text-right">{formatValue(info.available)}</td>
                                        <td className={`text-right ${info.loadRate > 100 ? 'text-[#ff3366]' : 'text-[#00ff88]'}`}>
                                            {info.loadRate}%
                                        </td>
                                        <td className="text-right">{info.overloadDays}</td>
                                        <td>
                                            {info.loadRate > 100 ? (
                                                <span className="px-2 py-0.5 rounded text-xs bg-[rgba(255,51,102,0.15)] text-[#ff3366]">超负荷</span>
                                            ) : info.loadRate > 80 ? (
                                                <span className="px-2 py-0.5 rounded text-xs bg-[rgba(245,158,11,0.15)] text-[#f59e0b]">紧张</span>
                                            ) : (
                                                <span className="px-2 py-0.5 rounded text-xs bg-[rgba(0,255,136,0.15)] text-[#00ff88]">正常</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>

            {/* 缺口明细 */}
            {gaps.length > 0 && (
                <Card title="人力缺口明细" icon="⚠️" variant="danger" glow>
                    <div className="space-y-2">
                        {gaps.map(g => (
                            <div key={g.stage} className="flex items-center justify-between p-3 rounded-lg bg-[rgba(255,51,102,0.08)] border border-[rgba(255,51,102,0.15)]">
                                <div className="flex items-center gap-3">
                                    <span className="text-[#ff3366] font-bold">{g.label}</span>
                                    <span className="text-sm text-[#94a3b8]">峰值 {g.demand}人 / 可用 {g.available}人</span>
                                </div>
                                <div className="text-[#ff3366] font-bold">缺口 {g.gap}人</div>
                            </div>
                        ))}
                        {peak.date && (
                            <div className="text-xs text-[#64748b] mt-2">
                                全局峰值出现在 <span className="text-[#e2e8f0] font-medium">{peak.date}</span>，
                                <span className="text-[#ff3366]">{STAGE_LABELS[peak.stage]}</span> 阶段需求达到 {peak.demand}人
                            </div>
                        )}
                    </div>
                </Card>
            )}

            {/* 机型系数配置 */}
            <ManpowerCoefficientTable />

            {configDrawerOpen && base !== 'all' && (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={() => { setConfigDrawerOpen(false); setIsEditing(false); }}>
                    <aside className="h-full w-full max-w-md overflow-y-auto border-l border-[rgba(255,255,255,0.12)] bg-[#0f172a] p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <div className="text-xs text-[#64748b]">配置优先级</div>
                                <h2 className="mt-1 text-xl font-bold text-white">{activeStageConfig.label}配置</h2>
                            </div>
                            <Button variant="secondary" onClick={() => { setConfigDrawerOpen(false); setIsEditing(false); }}>关闭</Button>
                        </div>

                        <div className="mt-4 rounded-lg border border-[rgba(0,212,255,0.18)] bg-[rgba(0,212,255,0.06)] p-3 text-xs text-[#94a3b8]">
                            阶段默认配置 / 设备类别覆盖 / 单机型覆盖。当前抽屉保存基地阶段默认配置；单机型覆盖继续在下方系数表维护。
                        </div>

                        <div className="mt-5 space-y-3">
                            {MANPOWER_STAGES.map(stage => {
                                const isActive = stage.key === activeStage;
                                return (
                                    <button
                                        key={stage.key}
                                        type="button"
                                        onClick={() => setActiveStage(stage.key)}
                                        className={`w-full rounded-lg border p-3 text-left transition-colors ${isActive ? 'border-[#00d4ff] bg-[rgba(0,212,255,0.10)]' : 'border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)]'}`}
                                    >
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="text-sm font-medium text-white">{stage.label}</span>
                                            <span className="text-xs text-[#64748b]">{stage.personnelLabel}</span>
                                        </div>
                                        <div className="mt-2">
                                            <Input
                                                type="number"
                                                min={0}
                                                value={editForm.personnel[stage.personnelKey] ?? 0}
                                                onChange={(e) => setEditForm(prev => ({
                                                    ...prev,
                                                    personnel: { ...prev.personnel, [stage.personnelKey]: Number(e.target.value) }
                                                }))}
                                            />
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="mt-5">
                            <label className="block text-xs text-[#94a3b8] mb-1">备注</label>
                            <Input
                                value={editForm.notes}
                                onChange={(e) => setEditForm(prev => ({ ...prev, notes: e.target.value }))}
                                placeholder="配置说明"
                            />
                        </div>

                        <div className="mt-6 flex justify-end gap-2">
                            <Button variant="secondary" onClick={() => { setConfigDrawerOpen(false); setIsEditing(false); }}>取消</Button>
                            <Button onClick={handleSave} disabled={saveStatus === 'saving'}>
                                {saveStatus === 'saving' ? '保存中...' : '保存配置'}
                            </Button>
                        </div>
                    </aside>
                </div>
            )}
        </div>
    );
}

export default Manpower;
