import { useEffect, useState, useMemo } from 'react';
import { Card, Button, Select } from '../components/ui/Card';
import axios from 'axios';

import { API_BASE_URL } from '../config/api.js';

// const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3004/api';

/**
 * WeeklyReport 页面 - 周报系统
 * 显示客户、区域、拉线、工序，同一合同不同阶段在一行
 */
export function WeeklyReport() {
    const [weeks, setWeeks] = useState([]);
    const [baseWeek, setBaseWeek] = useState('');
    const [compareWeek, setCompareWeek] = useState('');
    const [comparison, setComparison] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    // 获取周次列表
    useEffect(() => {
    const fetchWeeks = async () => {
            try {
        const response = await axios.get(`${API_BASE_URL}/week-data/list`);
        const weekData = response.data.data || [];
        const weekList = weekData.map(w => w.weekNumber || w).filter(w => w !== '未知');
        setWeeks(weekList);
        
        if (weekList.length >= 2) {
                    setBaseWeek(weekList[1]);
                    setCompareWeek(weekList[0]);
        } else if (weekList.length === 1) {
                    setBaseWeek(weekList[0]);
        }
            } catch (error) {
        console.error('获取周次失败:', error);
            }
    };
    
    fetchWeeks();
    }, []);

    // 对比两周数据
    const handleCompare = async () => {
    if (!baseWeek || !compareWeek) {
            alert('请选择基准周和对比周');
            return;
    }

    setIsLoading(true);
    try {
            const response = await axios.post(`${API_BASE_URL}/week-data/compare`, {
        base_week: baseWeek,
        compare_week: compareWeek
            });
            setComparison(response.data.data);
    } catch (error) {
            console.error('对比失败:', error);
            alert('对比失败: ' + (error.response?.data?.error || error.message));
    } finally {
            setIsLoading(false);
    }
    };

    // 合并所有变化数据
    const allChanges = useMemo(() => {
    if (!comparison) return [];
    
    const changes = [];
    
    // 新增项目
    (comparison.added || []).forEach(item => {
            changes.push({
        id: `added-${item.contract_no}`,
        contract_no: item.contract_no,
        process_name: item.process_name,
        customer: item.customer,
        region: item.region,
        base: item.base,
        line: item.line || '-',
        change_type: 'added',
        change_type_label: '新增',
        change_details: [],
        change_summary: '本周新增项目'
            });
    });
    
    // 移除项目
    (comparison.removed || []).forEach(item => {
            changes.push({
        id: `removed-${item.contract_no}`,
        contract_no: item.contract_no,
        process_name: item.process_name,
        customer: item.customer,
        region: item.region,
        base: item.base,
        line: item.line || '-',
        change_type: 'removed',
        change_type_label: '移除',
        change_details: [],
        change_summary: '本周移除项目'
            });
    });
    
    // 日期延后 - 按合同分组
    (comparison.delayed || []).forEach(item => {
            changes.push({
        id: `delayed-${item.contract_no}`,
        contract_no: item.contract_no,
        process_name: item.process_name,
        customer: item.customer,
        region: item.region,
        base: item.base,
        line: item.line || '-',
        change_type: 'delayed',
        change_type_label: '延后',
        change_details: item.changes || []
            });
    });
    
    // 日期提前 - 按合同分组
    (comparison.advanced || []).forEach(item => {
            changes.push({
        id: `advanced-${item.contract_no}`,
        contract_no: item.contract_no,
        process_name: item.process_name,
        customer: item.customer,
        region: item.region,
        base: item.base,
        line: item.line || '-',
        change_type: 'advanced',
        change_type_label: '提前',
        change_details: item.changes || []
            });
    });
    
    return changes;
    }, [comparison]);

    // 统计
    const stats = useMemo(() => ({
    added: comparison?.added?.length || 0,
    removed: comparison?.removed?.length || 0,
    delayed: comparison?.delayed?.length || 0,
    advanced: comparison?.advanced?.length || 0
    }), [comparison]);

    return (
    <div className="space-y-6">
            {/* 页面标题 */}
            <div className="flex items-center justify-between">
        <div>
                    <h1 className="text-2xl font-bold text-gradient">📈 周报系统</h1>
                    <p className="text-sm text-[#64748b] mt-1">对比周次数据变化，生成周报报告</p>
        </div>
            </div>

            {/* 周次选择 */}
            <Card title="选择周次" icon="📅" glow>
        <div className="flex flex-wrap gap-4 items-end">
                    <div className="w-48">
            <label className="block text-sm text-[#94a3b8] mb-2 font-medium">基准周（上周）</label>
            <Select value={baseWeek} onChange={(e) => setBaseWeek(e.target.value)}>
                            <option value="">请选择</option>
                            {weeks.map((week) => (
                <option key={week} value={week}>{week}</option>
                            ))}
            </Select>
                    </div>
                    
                    <div className="text-[#64748b] font-medium">→</div>
                    
                    <div className="w-48">
            <label className="block text-sm text-[#94a3b8] mb-2 font-medium">对比周（本周）</label>
            <Select value={compareWeek} onChange={(e) => setCompareWeek(e.target.value)}>
                            <option value="">请选择</option>
                            {weeks.map((week) => (
                <option key={week} value={week}>{week}</option>
                            ))}
            </Select>
                    </div>
                    
                    <Button onClick={handleCompare} disabled={isLoading}>
            {isLoading ? '对比中...' : '🔍 对比'}
                    </Button>
        </div>
            </Card>

            {/* 对比结果 */}
            {comparison && (
        <div className="space-y-4">
                    {/* 统计摘要 */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatItem icon="🆕" label="新增项目" value={stats.added} color="green" />
            <StatItem icon="🗑️" label="移除项目" value={stats.removed} color="red" />
            <StatItem icon="⏰" label="日期延后" value={stats.delayed} color="yellow" />
            <StatItem icon="🚀" label="日期提前" value={stats.advanced} color="blue" />
                    </div>

                    {/* 项目变化明细表 */}
                    <Card 
            title="项目变化明细" 
            icon="📋" 
            badge={`${allChanges.length}项变化`}
            glow
                    >
            {allChanges.length > 0 ? (
                            <ProjectChangeTable data={allChanges} />
            ) : (
                            <p className="text-[#64748b] text-center py-8">无变化数据</p>
            )}
                    </Card>
        </div>
            )}
    </div>
    );
}

/**
 * 统计项组件
 */
function StatItem({ icon, label, value, color }) {
    const colorClasses = {
    green: { text: 'text-[#00ff88]', bg: 'from-[rgba(0,255,136,0.15)] to-[rgba(0,255,136,0.05)]', border: 'border-[rgba(0,255,136,0.2)]' },
    red: { text: 'text-[#ff3366]', bg: 'from-[rgba(255,51,102,0.15)] to-[rgba(255,51,102,0.05)]', border: 'border-[rgba(255,51,102,0.2)]' },
    yellow: { text: 'text-[#f59e0b]', bg: 'from-[rgba(245,158,11,0.15)] to-[rgba(245,158,11,0.05)]', border: 'border-[rgba(245,158,11,0.2)]' },
    blue: { text: 'text-[#00d4ff]', bg: 'from-[rgba(0,212,255,0.15)] to-[rgba(0,212,255,0.05)]', border: 'border-[rgba(0,212,255,0.2)]' }
    };

    const style = colorClasses[color];

    return (
    <div className={`text-center p-5 rounded-xl bg-gradient-to-br ${style.bg} border ${style.border} hover:scale-105 transition-transform`}>
            <span className="text-2xl">{icon}</span>
            <p className={`text-3xl font-bold ${style.text} mt-2 text-glow`}>{value}</p>
            <p className="text-sm text-[#64748b] mt-1">{label}</p>
    </div>
    );
}

/**
 * 项目变化明细表格
 * 显示：客户、区域、拉线、工序、日期变化（多阶段一行）
 */
function ProjectChangeTable({ data }) {
    const [filters, setFilters] = useState({});
    const [openFilter, setOpenFilter] = useState(null);

    // 表格列定义
    const columns = [
    { key: 'change_type', label: '变化类型', width: '75px', filterable: true },
    { key: 'customer', label: '客户', width: '65px', filterable: true },
    { key: 'region', label: '区域', width: '65px', filterable: true },
    { key: 'line', label: '拉线', width: '100px', filterable: true },
    { key: 'contract_no', label: '合同号', width: '140px', filterable: true },
    { key: 'process_name', label: '工序', width: '130px', filterable: true },
    { key: 'change_details', label: '日期变化详情', width: 'auto', filterable: false }
    ];

    const getUniqueValues = (key) => {
    const values = [...new Set(data.map(item => item[key]).filter(Boolean))];
    return values.sort();
    };

    const filteredData = useMemo(() => {
    return data.filter(item => {
            return Object.entries(filters).every(([key, filterValue]) => {
        if (!filterValue) return true;
        const itemValue = String(item[key] || '').toLowerCase();
        return itemValue.includes(filterValue.toLowerCase());
            });
    });
    }, [data, filters]);

    const handleSetFilterValue = (key, value) => setFilters(prev => ({ ...prev, [key]: value }));
    const handleClearFilter = (key) => setFilters(prev => { const n = { ...prev }; delete n[key]; return n; });
    const handleClearAllFilters = () => setFilters({});

    useEffect(() => {
    const handleClickOutside = () => setOpenFilter(null);
    if (openFilter) {
            document.addEventListener('click', handleClickOutside);
            return () => document.removeEventListener('click', handleClickOutside);
    }
    }, [openFilter]);

    const getChangeTypeStyle = (type) => {
    switch (type) {
            case 'added': return { bg: 'bg-[#00ff88]/15', text: 'text-[#00ff88]', border: 'border-[#00ff88]/40', icon: '新增' };
            case 'removed': return { bg: 'bg-[#ff3366]/15', text: 'text-[#ff3366]', border: 'border-[#ff3366]/40', icon: '移除' };
            case 'delayed': return { bg: 'bg-[#f59e0b]/15', text: 'text-[#f59e0b]', border: 'border-[#f59e0b]/40', icon: '延后' };
            case 'advanced': return { bg: 'bg-[#00d4ff]/15', text: 'text-[#00d4ff]', border: 'border-[#00d4ff]/40', icon: '提前' };
            default: return { bg: 'bg-[#64748b]/10', text: 'text-[#64748b]', border: 'border-[#64748b]/30', icon: '-' };
    }
    };

    // 渲染日期变化详情 - 多阶段一行显示
    const renderChangeDetails = (item) => {
    if (item.change_type === 'added') {
            return <span className="text-[#00ff88]">本周新增项目</span>;
    }
    if (item.change_type === 'removed') {
            return <span className="text-[#ff3366]">本周移除项目</span>;
    }
    
    // 日期变化 - 同一合同多阶段在一行，换行显示
    return (
            <div className="space-y-1">
        {item.change_details.map((change, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-sm">
            <span className="text-[#94a3b8] whitespace-nowrap">{change.field}:</span>
            <span className="text-[#64748b] line-through">{change.oldDate}</span>
            <span className="text-[#94a3b8]">→</span>
            <span className={item.change_type === 'delayed' ? 'text-[#f59e0b]' : 'text-[#00d4ff]'}>
                            {change.newDate}
            </span>
            <span className={item.change_type === 'delayed' ? 'text-[#f59e0b] text-xs' : 'text-[#00d4ff] text-xs'}>
                            ({item.change_type === 'delayed' ? '+' : '-'}{change.days}天)
            </span>
                    </div>
        ))}
            </div>
    );
    };

    return (
    <div className="overflow-x-auto">
            <div className="max-h-[600px] overflow-y-auto">
        <table className="w-full text-sm">
                    <thead className="sticky top-0 z-10">
            <tr className="bg-[#1e293b]">
                            {columns.map(col => (
                <th 
                                    key={col.key} 
                                    className="text-left p-3 text-[#94a3b8] font-medium border-b border-[#334155] select-none whitespace-nowrap"
                                    style={{ width: col.width !== 'auto' ? col.width : undefined }}
                >
                                    <div className="flex items-center gap-1">
                    <span>{col.label}</span>
                    {col.filterable && (
                                            <div className="relative">
                        <button
                                                    onClick={(e) => {
                            e.stopPropagation();
                            setOpenFilter(openFilter === col.key ? null : col.key);
                                                    }}
                                                    className={`p-1 rounded hover:bg-[#334155] transition-colors ${filters[col.key] ? 'text-[#00d4ff]' : 'text-[#64748b]'}`}
                                                    title="筛选"
                        >
                                                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M3 3a1 1 0 011-1h12a1 1 0 011 1v3a1 1 0 01-.293.707L12 11.414V15a1 1 0 01-.293.707l-2 2A1 1 0 018 17v-5.586L3.293 6.707A1 1 0 013 6V3z" clipRule="evenodd" />
                                                    </svg>
                        </button>
                        
                        {openFilter === col.key && (
                                                    <div 
                            className="absolute top-full left-0 mt-1 w-48 bg-[#1e293b] border border-[#334155] rounded-lg shadow-xl z-50 p-2"
                            onClick={(e) => e.stopPropagation()}
                                                    >
                            <div className="text-xs text-[#64748b] mb-2 px-2">筛选 {col.label}</div>
                            <input
                                                            type="text"
                                                            placeholder="搜索..."
                                                            value={filters[col.key] || ''}
                                                            onChange={(e) => handleSetFilterValue(col.key, e.target.value)}
                                                            className="w-full px-2 py-1.5 text-xs bg-[#0f172a] border border-[#334155] rounded text-white placeholder-[#64748b] focus:outline-none focus:border-[#00d4ff]"
                                                            autoFocus
                            />
                            <div className="mt-2 max-h-32 overflow-y-auto">
                                                            {getUniqueValues(col.key).slice(0, 10).map(val => (
                                <button
                                                                    key={val}
                                                                    onClick={() => handleSetFilterValue(col.key, val)}
                                                                    className="w-full text-left px-2 py-1 text-xs text-[#94a3b8] hover:bg-[#334155] rounded truncate"
                                >
                                                                    {val}
                                </button>
                                                            ))}
                            </div>
                            {filters[col.key] && (
                                                            <button
                                onClick={() => handleClearFilter(col.key)}
                                className="w-full mt-2 pt-2 border-t border-[#334155] text-xs text-[#f59e0b] hover:text-[#fbbf24]"
                                                            >
                                清除筛选
                                                            </button>
                            )}
                                                    </div>
                        )}
                                            </div>
                    )}
                    {filters[col.key] && (
                                            <span className="text-[10px] bg-[#00d4ff]/20 text-[#00d4ff] px-1 rounded">
                        {String(filters[col.key]).length > 6 ? String(filters[col.key]).slice(0, 6) + '...' : filters[col.key]}
                                            </span>
                    )}
                                    </div>
                </th>
                            ))}
            </tr>
                    </thead>
                    <tbody>
            {filteredData.length > 0 ? (
                            filteredData.map((item) => {
                const typeStyle = getChangeTypeStyle(item.change_type);
                return (
                                    <tr key={item.id} className="border-b border-[#1e293b] hover:bg-[#1e293b]/50 transition-colors">
                    {/* 变化类型 */}
                    <td className="p-3">
                                            <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium border ${typeStyle.bg} ${typeStyle.text} ${typeStyle.border}`}>
                        {typeStyle.icon}
                                            </span>
                    </td>
                    {/* 客户 */}
                    <td className="p-3 text-[#94a3b8] whitespace-nowrap">{item.customer || '-'}</td>
                    {/* 区域 */}
                    <td className="p-3 text-[#94a3b8] whitespace-nowrap">{item.region || '-'}</td>
                    {/* 拉线 */}
                    <td className="p-3 text-[#64748b] whitespace-nowrap text-xs">{item.line || '-'}</td>
                    {/* 合同号 */}
                    <td className="p-3 text-[#00d4ff] font-medium whitespace-nowrap">{item.contract_no}</td>
                    {/* 工序 */}
                    <td className="p-3 text-white whitespace-nowrap">{item.process_name || '-'}</td>
                    {/* 日期变化详情 */}
                    <td className="p-3">{renderChangeDetails(item)}</td>
                                    </tr>
                );
                            })
            ) : (
                            <tr>
                <td colSpan={columns.length} className="p-8 text-center text-[#64748b]">
                                    没有匹配的数据
                </td>
                            </tr>
            )}
                    </tbody>
        </table>
            </div>
            
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#334155]">
        <div className="text-xs text-[#64748b]">
                    显示 <span className="text-white">{filteredData.length}</span> / {data.length} 条记录
                    {Object.keys(filters).length > 0 && <span className="ml-2 text-[#00d4ff]">(已筛选)</span>}
        </div>
        {Object.keys(filters).length > 0 && (
                    <button onClick={handleClearAllFilters} className="text-xs text-[#f59e0b] hover:text-[#fbbf24] underline">
            清除所有筛选
                    </button>
        )}
            </div>
    </div>
    );
}

export default WeeklyReport;
