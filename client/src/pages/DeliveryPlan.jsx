import { useEffect, useState } from 'react';
import { Card, Button, Input, Select, MultiSelect } from '../components/ui/Card';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3004/api';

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

    // 获取项目当前阶段（基于今天日期，互斥）
    const getCurrentStage = (project) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const d = {
        designEnd: project.design_end ? new Date(project.design_end) : null,
        purchaseEnd: project.purchase_end ? new Date(project.purchase_end) : null,
        machineStart: project.machine_install_start ? new Date(project.machine_install_start) : null,
        machineEnd: project.machine_install_end ? new Date(project.machine_install_end) : null,
        elecStart: project.elec_install_start ? new Date(project.elec_install_start) : null,
        elecEnd: project.elec_install_end ? new Date(project.elec_install_end) : null,
        debugStart: project.debug_start ? new Date(project.debug_start) : null,
        debugEnd: project.debug_end ? new Date(project.debug_end) : null,
        shipPlan: project.ship_plan_date ? new Date(project.ship_plan_date) : null,
        shipReady: project.ship_ready_date ? new Date(project.ship_ready_date) : null,
    };
    
    // 从后往前判断，找到当前所处的阶段
    if (d.shipReady && d.shipReady <= today) return 'completed';
    if (d.shipPlan && d.shipPlan <= today) return 'ship';
    if (d.debugStart && d.debugStart <= today && (!d.debugEnd || d.debugEnd > today)) return 'debug';
    if (d.elecStart && d.elecStart <= today && (!d.elecEnd || d.elecEnd > today)) return 'elec';
    if (d.machineStart && d.machineStart <= today && (!d.machineEnd || d.machineEnd > today)) return 'machine';
    if (d.purchaseEnd && d.purchaseEnd <= today && (!d.machineStart || d.machineStart > today)) return 'purchase';
    if (d.designEnd && d.designEnd <= today && (!d.purchaseEnd || d.purchaseEnd > today)) return 'design';
    if (d.designEnd && d.designEnd > today) return 'design'; // 设计进行中
    
    // 兜底：按已有计划日期归类
    if (d.shipPlan) return 'ship';
    if (d.debugStart || d.debugEnd) return 'debug';
    if (d.elecStart || d.elecEnd) return 'elec';
    if (d.machineStart || d.machineEnd) return 'machine';
    if (d.purchaseEnd) return 'purchase';
    if (d.designEnd) return 'design';
    
    return 'pending';
    };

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
    
    // 阶段过滤（使用统一的阶段计算逻辑）
    if (filters.stage && filters.stage !== 'all') {
            const currentStage = getCurrentStage(p);
            // 机装筛选包含 machine 和 elec 阶段
            if (filters.stage === 'machine') {
                if (!['machine', 'elec'].includes(currentStage)) return false;
            } else if (filters.stage === 'ship') {
                if (!['ship', 'completed'].includes(currentStage)) return false;
            } else if (currentStage !== filters.stage) {
                return false;
            }
    }
    
    return true;
    });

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
            <Card glow>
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
                            <option value="ship">待发货</option>
            </Select>
                    </div>
                    <Button onClick={() => fetchProjects()}>筛选</Button>
        </div>
            </Card>

            {/* 统计卡片 */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <Card variant="primary" className="p-4">
                    <div className="text-xs text-[#94a3b8]">总项目数</div>
                    <div className="text-2xl font-bold text-white">{filteredProjects.length}</div>
        </Card>
        <Card variant="success" className="p-4">
                    <div className="text-xs text-[#94a3b8]">BOM计划</div>
                    <div className="text-2xl font-bold text-[#00ff88]">
            {filteredProjects.filter(p => getCurrentStage(p) === 'design').length}
                    </div>
        </Card>
        <Card variant="warning" className="p-4">
                    <div className="text-xs text-[#94a3b8]">齐料计划</div>
                    <div className="text-2xl font-bold text-[#f59e0b]">
            {filteredProjects.filter(p => getCurrentStage(p) === 'purchase').length}
                    </div>
        </Card>
        <Card variant="primary" className="p-4">
                    <div className="text-xs text-[#94a3b8]">机装计划</div>
                    <div className="text-2xl font-bold text-[#00d4ff]">
            {filteredProjects.filter(p => ['machine', 'elec'].includes(getCurrentStage(p))).length}
                    </div>
        </Card>
        <Card variant="accent" className="p-4">
                    <div className="text-xs text-[#94a3b8]">调试计划</div>
                    <div className="text-2xl font-bold text-[#a78bfa]">
            {filteredProjects.filter(p => getCurrentStage(p) === 'debug').length}
                    </div>
        </Card>
        <Card variant="success" className="p-4">
                    <div className="text-xs text-[#94a3b8]">本月计划出货</div>
                    <div className="text-2xl font-bold text-[#00ff88]">
            {filteredProjects.filter(p => {
                            if (!p.ship_plan_date) return false;
                            const shipDate = new Date(p.ship_plan_date);
                            const now = new Date();
                            return shipDate.getMonth() === now.getMonth() && shipDate.getFullYear() === now.getFullYear();
            }).length}
                    </div>
        </Card>
            </div>

            {/* 交付计划表格 */}
            <Card glow className="overflow-hidden">
        <div className="overflow-x-auto">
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
            className="bg-[#1a1f3a] rounded-xl border border-[rgba(0,212,255,0.2)] shadow-[0_0_40px_rgba(0,212,255,0.2)] max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col"
            onClick={e => e.stopPropagation()}
                    >
            {/* 弹窗头部 */}
            <div className="px-6 py-4 border-b border-[rgba(255,255,255,0.08)] flex items-center justify-between">
                            <div>
                <h2 className="text-lg font-bold text-white">
                                    📋 {selectedProject.contract_no}
                </h2>
                <p className="text-sm text-[#94a3b8] mt-1">
                                    {selectedProject.process_name} · 共 {projectHistory?.totalVersions || 0} 个版本
                </p>
                            </div>
                            <button 
                onClick={handleCloseHistoryModal}
                className="w-8 h-8 rounded-lg bg-[rgba(255,51,102,0.1)] text-[#ff3366] hover:bg-[rgba(255,51,102,0.2)] transition-colors flex items-center justify-center"
                            >
                ✕
                            </button>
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
                                    {/* 版本对比表格 */}
                                    <table className="w-full text-xs">
                    <thead className="bg-[rgba(0,212,255,0.05)] sticky top-0">
                                            <tr>
                        <th className="px-3 py-2 text-left text-[#94a3b8]">版本</th>
                        <th className="px-3 py-2 text-left text-[#94a3b8]">周次</th>
                        <th className="px-3 py-2 text-left text-[#94a3b8]">导入时间</th>
                        <th className="px-3 py-2 text-center text-[#00d4ff]">BOM</th>
                        <th className="px-3 py-2 text-center text-[#f59e0b]">齐料</th>
                        <th className="px-3 py-2 text-center text-[#00d4ff]">机装</th>
                        <th className="px-3 py-2 text-center text-[#00ff88]">电装</th>
                        <th className="px-3 py-2 text-center text-[#a78bfa]">调试</th>
                        <th className="px-3 py-2 text-center text-[#f59e0b]">满足发货</th>
                        <th className="px-3 py-2 text-center text-[#f59e0b]">计划发货</th>
                                            </tr>
                    </thead>
                    <tbody>
                                            {projectHistory.history.map((version, idx) => {
                        const isLatest = idx === 0;
                        const prevVersion = projectHistory.history[idx + 1];
                        
                        // 检测变更
                        const hasChanged = (field) => {
                                                    if (!prevVersion) return false;
                                                    return version[field] !== prevVersion[field];
                        };
                        
                        return (
                                                    <tr 
                            key={version.id} 
                            className={`border-b border-[rgba(255,255,255,0.05)] ${isLatest ? 'bg-[rgba(0,212,255,0.05)]' : ''}`}
                                                    >
                            <td className="px-3 py-3">
                                                            <div className="flex items-center gap-2">
                                {isLatest && (
                                                                    <span className="px-1.5 py-0.5 bg-[#00d4ff]/20 text-[#00d4ff] text-[10px] rounded">最新</span>
                                )}
                                <span className="text-[#64748b]">V{projectHistory.totalVersions - idx}</span>
                                                            </div>
                            </td>
                            <td className="px-3 py-3 text-white">{version.week_number}</td>
                            <td className="px-3 py-3 text-[#94a3b8]">
                                                            {new Date(version.imported_at).toLocaleDateString('zh-CN')}
                            </td>
                            <td className={`px-3 py-3 text-center ${hasChanged('design_end') ? 'text-[#00d4ff] font-bold' : 'text-[#64748b]'}`}>
                                                            {version.design_end || '-'}
                            </td>
                            <td className={`px-3 py-3 text-center ${hasChanged('purchase_end') ? 'text-[#f59e0b] font-bold' : 'text-[#64748b]'}`}>
                                                            {version.purchase_end || '-'}
                            </td>
                            <td className={`px-3 py-3 text-center ${hasChanged('machine_install_end') ? 'text-[#00d4ff] font-bold' : 'text-[#64748b]'}`}>
                                                            {version.machine_install_end || '-'}
                            </td>
                            <td className={`px-3 py-3 text-center ${hasChanged('elec_install_end') ? 'text-[#00ff88] font-bold' : 'text-[#64748b]'}`}>
                                                            {version.elec_install_end || '-'}
                            </td>
                            <td className={`px-3 py-3 text-center ${hasChanged('debug_end') ? 'text-[#a78bfa] font-bold' : 'text-[#64748b]'}`}>
                                                            {version.debug_end || '-'}
                            </td>
                            <td className={`px-3 py-3 text-center ${hasChanged('ship_ready_date') ? 'text-[#f59e0b] font-bold' : 'text-[#64748b]'}`}>
                                                            {version.ship_ready_date || '-'}
                            </td>
                            <td className={`px-3 py-3 text-center ${hasChanged('ship_plan_date') ? 'text-[#f59e0b] font-bold' : 'text-[#64748b]'}`}>
                                                            {version.ship_plan_date || '-'}
                            </td>
                                                    </tr>
                        );
                                            })}
                    </tbody>
                                    </table>
                                    
                                    {/* 变更说明 */}
                                    <div className="mt-4 p-3 bg-[rgba(0,212,255,0.05)] rounded-lg">
                    <div className="text-xs text-[#94a3b8]">
                                            <span className="text-[#00d4ff] font-bold">蓝色加粗</span> = 较上一版本变更的日期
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
