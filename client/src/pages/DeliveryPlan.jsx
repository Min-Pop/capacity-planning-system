import { useEffect, useState } from 'react';
import { Card, Button, Input, Select, MultiSelect } from '../components/ui/Card';
import { calculateStage, getStageLabel, getStageColor } from '../utils/stageUtils';
import axios from 'axios';
import { API_BASE_URL } from '@config/api';

// const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3004/api';

/**
 * 交付计划看板页面 - 展示项目各阶段计划
 * 
 * 显示字段:
 * - 客户、区域/拉线、合同号、机型
 * - BOM清单(设计完成)、齐料(采购完成)
 * - 装配开始、装配完成、调试完成、计划出货
 */
export function DeliveryPlan() {
    const [projects, setProjects] = useState([]);
    const [weekOptions, setWeekOptions] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [filters, setFilters] = useState({
    search: '',
    customers: [],  // 多选客户
    regions: [],    // 多选区域
    lines: [],      // 多选拉线
    bases: [],      // 多选基地
    weekNumber: '',
    stage: 'all'
    });
    
    // 项目历史基线弹窗状态
    const [selectedProject, setSelectedProject] = useState(null);
    const [projectHistory, setProjectHistory] = useState(null);
    const [historyLoading, setHistoryLoading] = useState(false);

    // 获取项目列表
    const fetchProjects = async (weekNumber = filters.weekNumber) => {
    setIsLoading(true);
    try {
            const params = new URLSearchParams();
            if (weekNumber) {
        params.append('weekNumber', weekNumber);
            }
            
            const response = await axios.get(`${API_BASE_URL}/projects?${params}`);
            setProjects(response.data.data || []);
    } catch (error) {
            console.error('获取项目失败:', error);
    } finally {
            setIsLoading(false);
    }
    };

    useEffect(() => {
        const initialize = async () => {
            try {
                const response = await axios.get(`${API_BASE_URL}/projects/weekly-versions`);
                const versions = response.data?.data || [];
                const weeks = versions
                    .map(version => version.week_number)
                    .filter(Boolean);
                setWeekOptions(weeks);

                const latestWeek = weeks[0] || '';
                setFilters(prev => ({ ...prev, weekNumber: latestWeek }));
                await fetchProjects(latestWeek);
            } catch (error) {
                console.error('获取周次失败:', error);
                await fetchProjects('');
            }
        };

        initialize();
    }, []);
    
    // 获取项目历史基线
    const fetchProjectHistory = async (project) => {
    setHistoryLoading(true);
    setSelectedProject(project);
    try {
            const response = await axios.get(`${API_BASE_URL}/projects/${project.id}/history`);
            setProjectHistory(response.data.data);
    } catch (error) {
            console.error('获取项目历史失败:', error);
    } finally {
            setHistoryLoading(false);
    }
    };
    
    // 关闭历史弹窗
    const handleCloseHistoryModal = () => {
    setSelectedProject(null);
    setProjectHistory(null);
    };

    // 获取筛选选项（从项目数据中提取）
    const customerOptions = [...new Set(projects.map(p => p.customer).filter(Boolean))].map(c => ({ value: c, label: c }));
    const regionOptions = [...new Set(projects.map(p => p.region).filter(Boolean))].map(r => ({ value: r, label: r }));
    const lineOptions = [...new Set(projects.map(p => p.line).filter(Boolean))].map(l => ({ value: l, label: l || '-' }));
    const baseOptions = [...new Set(projects.map(p => p.base).filter(Boolean))].map(b => ({ value: b, label: b }));

    // 过滤项目
    const filteredProjects = projects.filter(p => {
    // 搜索过滤
    if (filters.search) {
            const search = filters.search.toLowerCase();
            const matchSearch = (
        p.contract_no?.toLowerCase().includes(search) ||
        p.process_name?.toLowerCase().includes(search) ||
        p.region?.toLowerCase().includes(search) ||
        p.customer?.toLowerCase().includes(search)
            );
            if (!matchSearch) return false;
    }
    
    // 客户多选过滤
    if (filters.customers && filters.customers.length > 0) {
            if (!filters.customers.includes(p.customer)) return false;
    }
    
    // 区域多选过滤
    if (filters.regions && filters.regions.length > 0) {
            if (!filters.regions.includes(p.region)) return false;
    }
    
    // 拉线多选过滤
    if (filters.lines && filters.lines.length > 0) {
            if (!filters.lines.includes(p.line)) return false;
    }
    
    // 基地多选过滤
    if (filters.bases && filters.bases.length > 0) {
            if (!filters.bases.includes(p.base)) return false;
    }
    
    // 阶段过滤（复用仓库统一阶段计算逻辑，独立阶段一一对应）
    if (filters.stage && filters.stage !== 'all') {
            const stage = calculateStage(p);
            const stageFilterMap = {
        'design': ['pending_design', 'design'],
        'purchase': ['purchase'],
        'machine': ['machine'],
        'elec': ['elec'],
        'debug': ['debug'],
        'fat': ['fat'],
        'ship': ['ship'],
        'done': ['done']
            };
            const allowedStages = stageFilterMap[filters.stage] || [filters.stage];
            if (!allowedStages.includes(stage)) return false;
    }
    
    return true;
    });

    // 格式化日期显示（完整格式）
    const formatDateFull = (dateStr) => {
        if (!dateStr) return null;
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return dateStr;
        return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
    };

    // 获取变更类型和样式
    const getChangeInfo = (current, previous) => {
        if (!previous) return { type: 'new', label: '新增', color: '#00ff88' };
        if (!current && previous) return { type: 'removed', label: '删除', color: '#ff3366' };
        if (current !== previous) {
            const curDate = new Date(current);
            const prevDate = new Date(previous);
            if (!isNaN(curDate.getTime()) && !isNaN(prevDate.getTime())) {
                const diff = curDate - prevDate;
                if (diff > 0) return { type: 'delayed', label: '延后', color: '#f59e0b' };
                if (diff < 0) return { type: 'advanced', label: '提前', color: '#00d4ff' };
            }
            return { type: 'changed', label: '变更', color: '#a78bfa' };
        }
        return { type: 'same', label: '', color: '#64748b' };
    };

    // 获取版本状态标记
    const getVersionStatus = (version, idx, total, history) => {
        const statuses = [];
        if (idx === 0) statuses.push({ label: '最新', color: '#00d4ff', bg: 'rgba(0,212,255,0.15)' });
        if (idx === total - 1) statuses.push({ label: '首次', color: '#00ff88', bg: 'rgba(0,255,136,0.15)' });
        if (version.lifecycle_status === 'shipped') statuses.push({ label: '已出货', color: '#475569', bg: 'rgba(71,85,105,0.15)' });
        // 检测是否从最新周消失（当前版本有但下一版本没有 = 这是最后一个出现的版本）
        const nextVersion = history[idx - 1];
        if (idx > 0 && !nextVersion) {
            statuses.push({ label: '消失', color: '#ff3366', bg: 'rgba(255,51,102,0.15)' });
        }
        return statuses;
    };

    // 生成稳定业务键
    const getBusinessKey = (project) => {
        const contract = project.contract_no || project.contractNo || '';
        const process = project.process_name || project.processName || '';
        return `${contract}#${process}`;
    };

    // 按周次倒序排序历史版本
    const sortHistoryByWeekDesc = (history) => {
        if (!history || !Array.isArray(history)) return [];
        return [...history].sort((a, b) => {
            const weekA = a.week_number || a.weekNumber || '';
            const weekB = b.week_number || b.weekNumber || '';
            // 假设周次格式为 YYYY-WXX，按字符串倒序
            return weekB.localeCompare(weekA);
        });
    };

    // 历史记录字段配置
    const HISTORY_FIELDS = [
        { key: 'design_end', label: 'BOM清单', color: '#00d4ff' },
        { key: 'purchase_end', label: '齐料', color: '#f59e0b' },
        { key: 'machine_install_start', label: '机装开始', color: '#00d4ff' },
        { key: 'machine_install_end', label: '机装完成', color: '#00ff88' },
        { key: 'elec_install_end', label: '电装', color: '#8b5cf6' },
        { key: 'debug_end', label: '调试', color: '#a78bfa' },
        { key: 'fat_end', label: 'FAT', color: '#ff3366' },
        { key: 'ship_ready_date', label: '满足发货', color: '#f59e0b' },
        { key: 'ship_plan_date', label: '计划发货', color: '#f59e0b' }
    ];

    // 格式化日期显示
    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return dateStr;
        return `${date.getMonth() + 1}/${date.getDate()}`;
    };

    return (
    <div className="space-y-6">
            {/* 页面标题 */}
            <div className="flex items-center justify-between">
        <div>
                    <h1 className="text-2xl font-bold text-gradient">📋 交付计划看板</h1>
                    <p className="text-sm text-[#64748b] mt-1">
            查看项目各阶段计划：BOM清单 → 齐料 → 装配 → 调试 → 出货
                    </p>
        </div>
        <Button onClick={() => fetchProjects()} disabled={isLoading}>
                    {isLoading ? (
            <span className="flex items-center gap-2">
                            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            加载中...
            </span>
                    ) : '🔄 刷新'}
        </Button>
            </div>

            {/* 筛选栏 */}
            <Card glow className="overflow-visible">
        <div className="flex flex-wrap gap-4 items-end">
                    <div className="flex-1 min-w-[180px]">
            <label className="block text-sm text-[#94a3b8] mb-2 font-medium">搜索</label>
            <Input
                            placeholder="合同号 / 机型"
                            value={filters.search}
                            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
                    </div>
                    <div className="w-28">
            <MultiSelect
                            key={`customer-${projects.length}`}
                            label="客户"
                            placeholder="全部客户"
                            options={customerOptions}
                            value={filters.customers}
                            onChange={(value) => setFilters({ ...filters, customers: value })}
            />
                    </div>
                    <div className="w-28">
            <MultiSelect
                            key={`region-${projects.length}`}
                            label="区域"
                            placeholder="全部区域"
                            options={regionOptions}
                            value={filters.regions}
                            onChange={(value) => setFilters({ ...filters, regions: value })}
            />
                    </div>
                    <div className="w-32">
            <MultiSelect
                            key={`line-${projects.length}`}
                            label="拉线"
                            placeholder="全部拉线"
                            options={lineOptions}
                            value={filters.lines}
                            onChange={(value) => setFilters({ ...filters, lines: value })}
            />
                    </div>
                    <div className="w-32">
            <MultiSelect
                            key={`base-${projects.length}`}
                            label="基地"
                            placeholder="全部基地"
                            options={baseOptions}
                            value={filters.bases}
                            onChange={(value) => setFilters({ ...filters, bases: value })}
            />
                    </div>
                    <div className="w-32">
            <label className="block text-sm text-[#94a3b8] mb-2 font-medium">周次</label>
            <Select
                            value={filters.weekNumber}
                            onChange={(e) => {
                                const weekNumber = e.target.value;
                                setFilters({ ...filters, weekNumber });
                                fetchProjects(weekNumber);
                            }}
            >
                            {weekOptions.map(week => (
                                <option key={week} value={week}>{week}</option>
                            ))}
            </Select>
                    </div>
                    <div className="w-36">
            <label className="block text-sm text-[#94a3b8] mb-2 font-medium">阶段</label>
            <Select
                            value={filters.stage}
                            onChange={(e) => setFilters({ ...filters, stage: e.target.value })}
            >
                            <option value="all">全部阶段</option>
                            <option value="design">设计/BOM</option>
                            <option value="purchase">采购/齐料</option>
                            <option value="machine">机装中</option>
                            <option value="elec">电装中</option>
                            <option value="debug">调试中</option>
                            <option value="fat">FAT中</option>
                            <option value="ship">待发货</option>
                            <option value="done">已出货</option>
            </Select>
                    </div>
                    <Button onClick={() => fetchProjects()}>筛选</Button>
        </div>
            </Card>

            {/* 统计卡片（互斥分组，每个项目只计入一个阶段，总和等于总项目数） */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-10 gap-3">
        <Card variant="primary" className="p-3">
                    <div className="text-xs text-[#94a3b8]">总项目数</div>
                    <div className="text-2xl font-bold text-white">{filteredProjects.length}</div>
        </Card>
        <Card variant="secondary" className="p-3">
                    <div className="text-xs text-[#94a3b8]">待设计</div>
                    <div className="text-2xl font-bold text-[#64748b]">
            {filteredProjects.filter(p => calculateStage(p) === 'pending_design').length}
                    </div>
        </Card>
        <Card variant="success" className="p-3">
                    <div className="text-xs text-[#94a3b8]">设计中</div>
                    <div className="text-2xl font-bold text-[#7c3aed]">
            {filteredProjects.filter(p => calculateStage(p) === 'design').length}
                    </div>
        </Card>
        <Card variant="warning" className="p-3">
                    <div className="text-xs text-[#94a3b8]">采购中</div>
                    <div className="text-2xl font-bold text-[#f59e0b]">
            {filteredProjects.filter(p => calculateStage(p) === 'purchase').length}
                    </div>
        </Card>
        <Card variant="primary" className="p-3">
                    <div className="text-xs text-[#94a3b8]">机装中</div>
                    <div className="text-2xl font-bold text-[#00d4ff]">
            {filteredProjects.filter(p => calculateStage(p) === 'machine').length}
                    </div>
        </Card>
        <Card variant="accent" className="p-3">
                    <div className="text-xs text-[#94a3b8]">电装中</div>
                    <div className="text-2xl font-bold text-[#8b5cf6]">
            {filteredProjects.filter(p => calculateStage(p) === 'elec').length}
                    </div>
        </Card>
        <Card variant="success" className="p-3">
                    <div className="text-xs text-[#94a3b8]">调试中</div>
                    <div className="text-2xl font-bold text-[#00ff88]">
            {filteredProjects.filter(p => calculateStage(p) === 'debug').length}
                    </div>
        </Card>
        <Card variant="danger" className="p-3">
                    <div className="text-xs text-[#94a3b8]">FAT中</div>
                    <div className="text-2xl font-bold text-[#ff3366]">
            {filteredProjects.filter(p => calculateStage(p) === 'fat').length}
                    </div>
        </Card>
        <Card variant="warning" className="p-3">
                    <div className="text-xs text-[#94a3b8]">待出货</div>
                    <div className="text-2xl font-bold text-[#f59e0b]">
            {filteredProjects.filter(p => calculateStage(p) === 'ship').length}
                    </div>
        </Card>
        <Card variant="secondary" className="p-3">
                    <div className="text-xs text-[#94a3b8]">已出货</div>
                    <div className="text-2xl font-bold text-[#475569]">
            {filteredProjects.filter(p => calculateStage(p) === 'done').length}
                    </div>
        </Card>
            </div>

            {/* 交付计划表格 */}
            <Card glow className="overflow-hidden">
        <div className="overflow-x-auto max-h-[60vh] overflow-y-auto">
                    <table className="tech-table text-xs delivery-plan-table">
            <thead>
                            <tr className="bg-[rgba(0,212,255,0.05)]">
                <th className="w-12">
                                    <div className="vertical-header">序号</div>
                </th>
                <th className="w-14">
                                    <div className="vertical-header">客户</div>
                </th>
                <th className="w-10">
                                    <div className="vertical-header">区域</div>
                </th>
                <th className="w-20">
                                    <div className="vertical-header">拉线</div>
                </th>
                <th className="w-16">
                                    <div className="vertical-header">基地</div>
                </th>
                <th className="w-28">
                                    <div className="vertical-header">合同号</div>
                </th>
                <th className="w-24">
                                    <div className="vertical-header">机型</div>
                </th>
                <th className="min-w-[90px] text-center text-[#00d4ff]">BOM清单</th>
                <th className="min-w-[80px] text-center text-[#f59e0b]">齐料</th>
                <th className="min-w-[90px] text-center text-[#00d4ff]">机装开始</th>
                <th className="min-w-[90px] text-center text-[#00ff88]">机装完成</th>
                <th className="min-w-[90px] text-center text-[#a78bfa]">调试完成</th>
                <th className="min-w-[90px] text-center text-[#f59e0b]">计划出货</th>
                            </tr>
            </thead>
            <tbody>
                            {isLoading ? (
                <tr>
                                    <td colSpan={13} className="py-8 text-center text-[#64748b]">
                    <span className="flex items-center justify-center gap-2">
                                            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                            </svg>
                                            加载中...
                    </span>
                                    </td>
                </tr>
                            ) : filteredProjects.length === 0 ? (
                <tr>
                                    <td colSpan={13} className="py-8 text-center text-[#64748b]">
                    <div className="text-4xl mb-2">📭</div>
                    暂无项目数据
                                    </td>
                </tr>
                            ) : (
                filteredProjects.map((project, index) => (
                    <tr 
                                            key={project.id} 
                                            className="hover:bg-[rgba(0,212,255,0.05)] cursor-pointer transition-colors"
                                            onClick={() => fetchProjectHistory(project)}
                                            title="点击查看历史基线"
                    >
                                            <td className="text-center text-[#64748b]">{project.seq_no || index + 1}</td>
                                            <td className="font-medium text-[11px]">{project.customer || '-'}</td>
                                            <td className="text-[#94a3b8] text-[10px]">{project.region || '-'}</td>
                                            <td className="text-[#94a3b8] text-[10px]">{project.line || '-'}</td>
                                            <td className="text-[#94a3b8] text-[10px]">{project.base || '-'}</td>
                                            <td className="font-mono text-[#00d4ff] text-[11px]">
                        {project.contract_no}
                                            </td>
                                            <td className="max-w-[120px] truncate" title={project.process_name}>
                        {project.process_name}
                                            </td>
                                            
                                            <td className="text-center text-[#00d4ff]">{formatDate(project.design_end)}</td>
                                            <td className="text-center text-[#f59e0b]">{formatDate(project.purchase_end)}</td>
                                            <td className="text-center text-[#00d4ff]">{formatDate(project.machine_install_start)}</td>
                                            <td className="text-center text-[#00ff88]">{formatDate(project.machine_install_end)}</td>
                                            <td className="text-center text-[#a78bfa]">{formatDate(project.debug_end)}</td>
                                            <td className="text-center text-[#f59e0b]">{formatDate(project.ship_plan_date)}</td>
                    </tr>
                ))
                            )}
            </tbody>
                    </table>
        </div>
        
        {/* 分页信息 */}
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-[rgba(255,255,255,0.08)]">
                    <span className="text-sm text-[#64748b]">
            显示 <span className="text-white font-medium">{filteredProjects.length}</span> 条记录
            {filters.weekNumber && (
                            <span className="ml-2 text-[#94a3b8]">周次: {filters.weekNumber}</span>
            )}
                    </span>
                    <div className="flex items-center gap-4">
            {/* 图例 */}
            <div className="flex items-center gap-3 text-[10px] text-[#64748b]">
                            <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#00ff88]"></span> 已完成
                            </span>
                            <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#f59e0b] animate-pulse"></span> 进行中
                            </span>
                            <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#64748b]"></span> 未开始
                            </span>
            </div>
            <div className="flex gap-2">
                            <Button variant="secondary" size="sm" disabled>
                上一页
                            </Button>
                            <Button variant="secondary" size="sm" disabled>
                下一页
                            </Button>
            </div>
                    </div>
        </div>
            </Card>
            
            {/* 项目历史基线弹窗 */}
            {selectedProject && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={handleCloseHistoryModal}>
                    <div 
            className="bg-[#1a1f3a] rounded-xl border border-[rgba(0,212,255,0.2)] shadow-[0_0_40px_rgba(0,212,255,0.2)] max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col"
            onClick={e => e.stopPropagation()}
                    >
            {/* 弹窗头部 - 完善信息展示 */}
            <div className="px-6 py-4 border-b border-[rgba(255,255,255,0.08)]">
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    {/* 标题区：客户、合同号、设备/工序 */}
                                    <div className="flex items-center gap-3 flex-wrap">
                                        <h2 className="text-lg font-bold text-white">
                                            📋 {selectedProject.contract_no || '无合同号'}
                                        </h2>
                                        {selectedProject.customer && (
                                            <span className="px-2 py-0.5 bg-[rgba(0,212,255,0.1)] text-[#00d4ff] text-xs rounded">
                                                {selectedProject.customer}
                                            </span>
                                        )}
                                        <span 
                                            className="px-2 py-0.5 text-xs rounded"
                                            style={{ 
                                                backgroundColor: `${getStageColor(calculateStage(selectedProject))}20`,
                                                color: getStageColor(calculateStage(selectedProject))
                                            }}
                                        >
                                            {getStageLabel(calculateStage(selectedProject))}
                                        </span>
                                    </div>
                                    {/* 副标题：设备/工序、拉线、基地 */}
                                    <div className="flex items-center gap-4 mt-2 text-sm text-[#94a3b8]">
                                        <span className="text-white font-medium">{selectedProject.process_name || '-'}</span>
                                        <span className="text-[#475569]">|</span>
                                        <span>拉线: {selectedProject.line || '-'}</span>
                                        <span className="text-[#475569]">|</span>
                                        <span>基地: {selectedProject.base || '-'}</span>
                                        <span className="text-[#475569]">|</span>
                                        <span>区域: {selectedProject.region || '-'}</span>
                                    </div>
                                    {/* 业务键提示 */}
                                    <div className="mt-1 text-xs text-[#475569]">
                                        业务键: {getBusinessKey(selectedProject)}
                                    </div>
                                </div>
                                <button 
                                    onClick={handleCloseHistoryModal}
                                    className="w-8 h-8 rounded-lg bg-[rgba(255,51,102,0.1)] text-[#ff3366] hover:bg-[rgba(255,51,102,0.2)] transition-colors flex items-center justify-center ml-4 shrink-0"
                                >
                                    ✕
                                </button>
                            </div>
            </div>
            
            {/* 弹窗内容 */}
            <div className="flex-1 overflow-auto p-6">
                            {historyLoading ? (
                <div className="flex items-center justify-center py-12">
                                    <svg className="animate-spin h-8 w-8 text-[#00d4ff]" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                    <span className="ml-3 text-[#94a3b8]">加载历史记录...</span>
                </div>
                            ) : projectHistory?.history?.length > 0 ? (
                <div className="space-y-4">
                                    {/* 版本对比表格 - 按周次倒序 */}
                                    <table className="w-full text-xs">
                        <thead className="bg-[rgba(0,212,255,0.05)] sticky top-0">
                                            <tr>
                            <th className="px-3 py-2 text-left text-[#94a3b8] w-24">版本</th>
                            <th className="px-3 py-2 text-left text-[#94a3b8] w-20">周次</th>
                            <th className="px-3 py-2 text-left text-[#94a3b8] w-24">导入时间</th>
                                                {HISTORY_FIELDS.map(field => (
                                                    <th 
                                                        key={field.key} 
                                                        className="px-2 py-2 text-center"
                                                        style={{ color: field.color, minWidth: '100px' }}
                                                    >
                                                        {field.label}
                                                    </th>
                                                ))}
                                            </tr>
                        </thead>
                        <tbody>
                                            {(() => {
                                                const sortedHistory = sortHistoryByWeekDesc(projectHistory.history);
                                                const totalVersions = sortedHistory.length;
                                                return sortedHistory.map((version, idx) => {
                                                    const isLatest = idx === 0;
                                                    const isFirst = idx === totalVersions - 1;
                                                    const prevVersion = sortedHistory[idx + 1];
                                                    const versionNum = totalVersions - idx;
                                                    const statuses = getVersionStatus(version, idx, totalVersions, sortedHistory);

                                                    return (
                                                        <tr 
                                                            key={version.id || idx} 
                                                            className={`border-b border-[rgba(255,255,255,0.05)] ${isLatest ? 'bg-[rgba(0,212,255,0.05)]' : ''} ${isFirst ? 'bg-[rgba(0,255,136,0.03)]' : ''}`}
                                                        >
                                                            {/* 版本列 */}
                                                            <td className="px-3 py-3">
                                                                <div className="flex flex-col gap-1">
                                                                    <div className="flex items-center gap-1.5">
                                                                        <span className="text-[#64748b] font-mono">V{versionNum}</span>
                                                                    </div>
                                                                    <div className="flex flex-wrap gap-1">
                                                                        {statuses.map((status, sIdx) => (
                                                                            <span 
                                                                                key={sIdx}
                                                                                className="px-1 py-0.5 text-[10px] rounded"
                                                                                style={{ 
                                                                                    backgroundColor: status.bg,
                                                                                    color: status.color
                                                                                }}
                                                                            >
                                                                                {status.label}
                                                                            </span>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            {/* 周次列 */}
                                                            <td className="px-3 py-3 text-white font-medium">{version.week_number || version.weekNumber || '-'}</td>
                                                            {/* 导入时间列 */}
                                                            <td className="px-3 py-3 text-[#94a3b8]">
                                                                {version.imported_at ? new Date(version.imported_at).toLocaleDateString('zh-CN') : '-'}
                                                            </td>
                                                            {/* 各字段列 */}
                                                            {HISTORY_FIELDS.map(field => {
                                                                const currentVal = version[field.key];
                                                                const prevVal = prevVersion ? prevVersion[field.key] : null;
                                                                const changeInfo = getChangeInfo(currentVal, prevVal);
                                                                const displayCurrent = formatDateFull(currentVal) || '-';
                                                                const displayPrev = formatDateFull(prevVal);
                                                                const hasChanged = changeInfo.type !== 'same';

                                                                return (
                                                                    <td 
                                                                        key={field.key}
                                                                        className="px-2 py-3 text-center"
                                                                    >
                                                                        {hasChanged ? (
                                                                            <div className="flex flex-col items-center gap-0.5">
                                                                                <span 
                                                                                    className="font-bold text-xs"
                                                                                    style={{ color: changeInfo.color }}
                                                                                >
                                                                                    {displayCurrent}
                                                                                </span>
                                                                                {displayPrev && (
                                                                                    <span className="text-[10px] text-[#475569]">
                                                                                        ← {displayPrev}
                                                                                    </span>
                                                                                )}
                                                                                <span 
                                                                                    className="text-[10px] px-1 rounded"
                                                                                    style={{ 
                                                                                        backgroundColor: `${changeInfo.color}20`,
                                                                                        color: changeInfo.color
                                                                                    }}
                                                                                >
                                                                                    {changeInfo.label}
                                                                                </span>
                                                                            </div>
                                                                        ) : (
                                                                            <span className="text-[#64748b]">{displayCurrent}</span>
                                                                        )}
                                                                    </td>
                                                                );
                                                            })}
                                                        </tr>
                                                    );
                                                });
                                            })()}
                        </tbody>
                                    </table>
                                    
                                    {/* 变更图例说明 */}
                                    <div className="mt-4 p-3 bg-[rgba(0,212,255,0.05)] rounded-lg space-y-2">
                                        <div className="text-xs text-[#94a3b8] font-medium">变更图例</div>
                                        <div className="flex flex-wrap gap-3 text-[10px]">
                                            <span className="flex items-center gap-1">
                                                <span className="w-2 h-2 rounded-full bg-[#00ff88]"></span>
                                                <span className="text-[#64748b]">新增日期</span>
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <span className="w-2 h-2 rounded-full bg-[#ff3366]"></span>
                                                <span className="text-[#64748b]">删除日期</span>
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <span className="w-2 h-2 rounded-full bg-[#f59e0b]"></span>
                                                <span className="text-[#64748b]">日期延后</span>
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <span className="w-2 h-2 rounded-full bg-[#00d4ff]"></span>
                                                <span className="text-[#64748b]">日期提前</span>
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <span className="w-2 h-2 rounded-full bg-[#a78bfa]"></span>
                                                <span className="text-[#64748b]">其他变更</span>
                                            </span>
                                        </div>
                                        <div className="text-[10px] text-[#475569] mt-1">
                                            显示格式：当前值 ← 上一版本值，变更类型标签
                                        </div>
                                    </div>
                </div>
                            ) : (
                <div className="text-center py-12 text-[#64748b]">
                                    <div className="text-4xl mb-2">📭</div>
                                    暂无历史记录
                </div>
                            )}
            </div>
                    </div>
        </div>
            )}
    </div>
    );
}

export default DeliveryPlan;
