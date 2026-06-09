/**
 * 统一筛选栏组件 - 所有视图共用
 * 支持：自动折叠、全部选项、客户按项目数排序、时间起点/范围/间隔平铺
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../../config/api.js';

// const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3004/api';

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

const STAGE_OPTIONS = [
    { value: 'pending_design', label: '待设计' },
    { value: 'design', label: '设计' },
    { value: 'purchase', label: '采购' },
    { value: 'machine', label: '机装' },
    { value: 'elec', label: '电装' },
    { value: 'debug', label: '调试' },
    { value: 'ship', label: '出货' }
];

const MACHINE_TYPE_OPTIONS = [
    { value: '超声波', label: '超声波' },
    { value: '转接片', label: '转接片' },
    { value: '顶盖焊', label: '顶盖焊' },
    { value: '密封钉', label: '密封钉' },
    { value: '其他', label: '其他' }
];

const BASE_OPTIONS = [
    { value: 'all', label: '全部' },
    { value: 'huizhou', label: '惠州' },
    { value: 'liyang', label: '溧阳' },
    { value: 'huizhou8', label: '惠州8仓' },
    { value: 'huizhou11', label: '惠州11仓' },
    { value: 'huizhou12', label: '惠州12仓' }
];

const TIME_RANGE_OPTIONS = [
    { value: '1w', label: '近1周' },
    { value: '1m', label: '近1月' },
    { value: '3m', label: '近3月' },
    { value: '6m', label: '近6月' },
    { value: '12m', label: '近1年' }
];

const INTERVAL_OPTIONS = [
    { value: '1', label: '1天' },
    { value: '5', label: '5天' },
    { value: '7', label: '7天' },
    { value: '10', label: '10天' },
    { value: '15', label: '15天' },
    { value: '30', label: '30天' },
    { value: 'week', label: '按周' },
    { value: 'half-month', label: '按半月' },
    { value: 'month', label: '按月' }
];

/**
 * 检测内容是否换行的 Hook
 */
function useWrapDetection(ref) {
    const [isWrapped, setIsWrapped] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        const check = () => {
            const children = el.children;
            if (children.length < 2) {
                setIsWrapped(false);
                return;
            }
            const firstTop = children[0].getBoundingClientRect().top;
            const lastTop = children[children.length - 1].getBoundingClientRect().top;
            setIsWrapped(lastTop > firstTop + 2);
        };

        const ro = new ResizeObserver(check);
        ro.observe(el);
        check();

        return () => ro.disconnect();
    }, [ref]);

    return isWrapped;
}

/**
 * 可折叠多选筛选组（含"全部"按钮）
 * 当选项过多换行时，支持单独展开/收起
 */
function MultiSelectFilter({ label, options, value, onChange, allLabel = '全部' }) {
    const selected = Array.isArray(value) ? value : [];
    const allSelected = options.length > 0 && options.every(opt => selected.includes(opt.value));
    const [expanded, setExpanded] = useState(true);
    const contentRef = useRef(null);
    const isWrapped = useWrapDetection(contentRef);

    const toggleAll = () => {
        if (allSelected) {
            onChange([]);
        } else {
            onChange(options.map(o => o.value));
        }
    };

    const toggleItem = (optValue) => {
        if (selected.includes(optValue)) {
            onChange(selected.filter(v => v !== optValue));
        } else {
            onChange([...selected, optValue]);
        }
    };

    return (
        <div className="flex items-start gap-2">
            <label className="text-[#94a3b8] text-sm whitespace-nowrap pt-1.5">{label}:</label>
            <div className="flex flex-wrap gap-1.5">
                <div
                    ref={contentRef}
                    className={`flex flex-wrap gap-1.5 transition-all duration-200 ${
                        isWrapped && !expanded ? 'max-h-[36px] overflow-hidden' : ''
                    }`}
                >
                    <button
                        onClick={toggleAll}
                        className={`px-2.5 py-1 text-xs rounded-md transition-all border shrink-0 ${
                            allSelected
                                ? 'bg-[rgba(0,212,255,0.25)] text-[#00d4ff] border-[rgba(0,212,255,0.4)] font-medium'
                                : 'bg-[rgba(0,0,0,0.2)] text-[#64748b] border-[rgba(255,255,255,0.05)] hover:text-[#94a3b8]'
                        }`}
                    >
                        {allLabel}
                    </button>
                    {options.map(opt => {
                        const isSelected = selected.includes(opt.value);
                        return (
                            <button
                                key={opt.value}
                                onClick={() => toggleItem(opt.value)}
                                className={`px-2.5 py-1 text-xs rounded-md transition-all border shrink-0 ${
                                    isSelected
                                        ? 'bg-[rgba(0,212,255,0.15)] text-[#00d4ff] border-[rgba(0,212,255,0.3)]'
                                        : 'bg-[rgba(0,0,0,0.2)] text-[#64748b] border-[rgba(255,255,255,0.05)] hover:text-[#94a3b8]'
                                }`}
                            >
                                {opt.label}
                            </button>
                        );
                    })}
                </div>
                {isWrapped && (
                    <button
                        onClick={() => setExpanded(!expanded)}
                        className="px-2.5 py-1 text-xs rounded-md transition-all border shrink-0 bg-[rgba(0,0,0,0.2)] text-[#64748b] border-[rgba(255,255,255,0.05)] hover:text-[#00d4ff] hover:border-[rgba(0,212,255,0.2)] flex items-center gap-1"
                    >
                        {expanded ? (
                            <>
                                <span>收起</span>
                                <span>▲</span>
                            </>
                        ) : (
                            <>
                                <span>展开</span>
                                <span>▼</span>
                            </>
                        )}
                    </button>
                )}
            </div>
        </div>
    );
}

/**
 * 平铺单选筛选组
 */
function SingleSelectFilter({ label, options, value, onChange }) {
    return (
        <div className="flex items-start gap-2">
            <label className="text-[#94a3b8] text-sm whitespace-nowrap pt-1.5">{label}:</label>
            <div className="flex flex-wrap gap-1.5">
                {options.map(opt => {
                    const isSelected = value === opt.value;
                    return (
                        <button
                            key={opt.value}
                            onClick={() => onChange(opt.value)}
                            className={`px-2.5 py-1 text-xs rounded-md transition-all border shrink-0 ${
                                isSelected
                                    ? 'bg-[rgba(0,212,255,0.15)] text-[#00d4ff] border-[rgba(0,212,255,0.3)]'
                                    : 'bg-[rgba(0,0,0,0.2)] text-[#64748b] border-[rgba(255,255,255,0.05)] hover:text-[#94a3b8]'
                            }`}
                        >
                            {opt.label}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

/**
 * 日期筛选
 */
function DateFilter({ label, value, onChange }) {
    return (
        <div className="flex items-center gap-2">
            <label className="text-[#94a3b8] text-sm whitespace-nowrap">{label}:</label>
            <input
                type="date"
                value={value || ''}
                onChange={(e) => onChange(e.target.value)}
                style={{ colorScheme: 'dark' }}
                className="bg-[rgba(0,0,0,0.3)] border border-[rgba(0,212,255,0.2)] text-white text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:border-[#00d4ff] transition-colors"
            />
        </div>
    );
}

/**
 * 统一筛选栏组件
 */
export function FilterBar({ values = {}, onChange }) {
    const [customerOptions, setCustomerOptions] = useState([]);
    const [weekOptions, setWeekOptions] = useState([]);
    const [expanded, setExpanded] = useState(true);
    const contentRef = useRef(null);
    const isWrapped = useWrapDetection(contentRef);

    // 动态加载客户列表并按项目数排序
    useEffect(() => {
        axios.get(`${API_BASE_URL}/projects?fields=customer,process_name`).then(res => {
            if (res.data?.data) {
                const projects = res.data.data;

                // 统计每个客户的项目数量
                const customerCount = {};
                projects.forEach(p => {
                    const c = p.customer || '未知客户';
                    customerCount[c] = (customerCount[c] || 0) + 1;
                });

                // 按数量降序排列
                const sorted = Object.entries(customerCount)
                    .sort((a, b) => b[1] - a[1])
                    .map(([name, count]) => ({
                        value: name,
                        label: `${name} (${count})`
                    }));

                setCustomerOptions(sorted);
            }
        }).catch(() => {});
    }, []);

    // 动态加载周次版本列表
    useEffect(() => {
        axios.get(`${API_BASE_URL}/projects/weekly-versions`).then(res => {
            if (res.data?.data) {
                const versions = res.data.data;
                const options = [
                    { value: 'latest', label: '最新周次（含历史）' },
                    ...versions.map(v => ({
                        value: v.week_number,
                        label: v.week_number
                    }))
                ];
                setWeekOptions(options);
            }
        }).catch(() => {
            setWeekOptions([{ value: 'latest', label: '最新周次（含历史）' }]);
        });
    }, []);

    const handleChange = useCallback((key, value) => {
        onChange?.({ ...values, [key]: value });
    }, [values, onChange]);

    // 默认时间起点：今天
    const defaultTimeStart = (() => {
        const d = new Date();
        const offset = d.getTimezoneOffset() * 60000;
        return new Date(d.getTime() - offset).toISOString().slice(0, 10);
    })();

    const currentValues = {
        base: values.base ?? 'all',
        customers: values.customers ?? [],
        machineTypes: values.machineTypes ?? [],
        stages: values.stages ?? [],
        weekNumber: values.weekNumber || 'latest',
        timeStart: values.timeStart || defaultTimeStart,
        timeRange: values.timeRange || '3m',
        interval: values.interval || '10',
        ...values
    };

    return (
        <div className="glass border border-[rgba(0,212,255,0.1)] rounded-xl px-4 py-3">
            <div
                ref={contentRef}
                className={`flex flex-wrap items-start gap-4 transition-all duration-300 ${
                    isWrapped && !expanded ? 'max-h-[44px] overflow-hidden' : ''
                }`}
            >
                {/* 周次 - 下拉选择 */}
                <div className="flex items-center gap-2">
                    <label className="text-[#94a3b8] text-sm whitespace-nowrap">周次:</label>
                    <select
                        value={currentValues.weekNumber}
                        onChange={(e) => handleChange('weekNumber', e.target.value)}
                        className="bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.1)] text-white text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:border-[#00d4ff] transition-colors min-w-[160px]"
                    >
                        {weekOptions.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                </div>

                {/* 基地 */}
                <SingleSelectFilter
                    label="基地"
                    options={BASE_OPTIONS}
                    value={currentValues.base}
                    onChange={(v) => handleChange('base', v)}
                />

                {/* 客户 */}
                <MultiSelectFilter
                    label="客户"
                    options={customerOptions}
                    value={currentValues.customers}
                    onChange={(v) => handleChange('customers', v)}
                />

                {/* 机型 */}
                <MultiSelectFilter
                    label="机型"
                    options={MACHINE_TYPE_OPTIONS}
                    value={currentValues.machineTypes}
                    onChange={(v) => handleChange('machineTypes', v)}
                />

                {/* 阶段 */}
                <MultiSelectFilter
                    label="阶段"
                    options={STAGE_OPTIONS}
                    value={currentValues.stages}
                    onChange={(v) => handleChange('stages', v)}
                />

                {/* 时间起点 */}
                <DateFilter
                    label="起点"
                    value={currentValues.timeStart}
                    onChange={(v) => handleChange('timeStart', v)}
                />

                {/* 时间范围 */}
                <SingleSelectFilter
                    label="范围"
                    options={TIME_RANGE_OPTIONS}
                    value={currentValues.timeRange}
                    onChange={(v) => handleChange('timeRange', v)}
                />

                {/* 间隔 */}
                <SingleSelectFilter
                    label="间隔"
                    options={INTERVAL_OPTIONS}
                    value={currentValues.interval}
                    onChange={(v) => handleChange('interval', v)}
                />
            </div>

            {/* 展开/收起按钮 */}
            {isWrapped && (
                <div className="flex justify-end mt-2">
                    <button
                        onClick={() => setExpanded(!expanded)}
                        className="text-xs text-[#64748b] hover:text-[#00d4ff] transition-colors flex items-center gap-1"
                    >
                        {expanded ? (
                            <>
                                <span>收起筛选</span>
                                <span>▲</span>
                            </>
                        ) : (
                            <>
                                <span>展开筛选</span>
                                <span>▼</span>
                            </>
                        )}
                    </button>
                </div>
            )}
        </div>
    );
}

export default FilterBar;
