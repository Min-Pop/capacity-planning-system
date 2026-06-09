import { useEffect, useState } from 'react';
import { Card, Button, Input, Select, Badge } from '../components/ui/Card';
import axios from 'axios';

import { API_BASE_URL } from '../config/api.js';

// const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3004/api';

/**
 * Projects 页面 - 科技风格项目列表
 */
export function Projects() {
    const [projects, setProjects] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [filters, setFilters] = useState({
    search: '',
    base: 'all',
    weekNumber: ''
    });

    // 获取项目列表
    const fetchProjects = async () => {
    setIsLoading(true);
    try {
            const params = new URLSearchParams();
            if (filters.base && filters.base !== 'all') {
        params.append('base', filters.base);
            }
            if (filters.weekNumber) {
        params.append('weekNumber', filters.weekNumber);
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
    fetchProjects();
    }, []);

    // 过滤项目
    const filteredProjects = projects.filter(p => {
    if (filters.search) {
            const search = filters.search.toLowerCase();
            return (
        p.contract_no?.toLowerCase().includes(search) ||
        p.process_name?.toLowerCase().includes(search) ||
        p.region?.toLowerCase().includes(search)
            );
    }
    return true;
    });

    // 获取阶段标签样式
    const getStageBadge = (stage) => {
    const stageMap = {
            pending_design: { label: '待设计', variant: 'primary' },
            design: { label: '设计', variant: 'purple' },
            purchase: { label: '采购', variant: 'warning' },
            material: { label: '发料', variant: 'warning' },
            machine: { label: '机装', variant: 'primary' },
            elec: { label: '电装', variant: 'purple' },
      debug: { label: '调试', variant: 'success' },
      fat: { label: 'FAT', variant: 'warning' },
      ship: { label: '发货', variant: 'primary' },
      done: { label: '已出货', variant: 'success' },
    };
    const s = stageMap[stage] || { label: stage, variant: 'primary' };
    return <Badge variant={s.variant}>{s.label}</Badge>;
    };

    return (
    <div className="space-y-6">
            {/* 页面标题 */}
            <div className="flex items-center justify-between">
        <div>
                    <h1 className="text-2xl font-bold text-gradient">📁 项目列表</h1>
                    <p className="text-sm text-[#64748b] mt-1">查看和管理所有项目数据</p>
        </div>
        <Button onClick={fetchProjects} disabled={isLoading}>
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
                    <div className="flex-1 min-w-[200px]">
            <label className="block text-sm text-[#94a3b8] mb-2 font-medium">搜索</label>
            <Input
                            placeholder="合同号 / 工序名称 / 区域"
                            value={filters.search}
                            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
                    </div>
                    <div className="w-40">
            <label className="block text-sm text-[#94a3b8] mb-2 font-medium">基地</label>
            <Select
                            value={filters.base}
                            onChange={(e) => setFilters({ ...filters, base: e.target.value })}
            >
                            <option value="all">全部</option>
                            <option value="huizhou">惠州</option>
                            <option value="liyang">溧阳</option>
                            <option value="huizhou8">惠州8仓</option>
                            <option value="huizhou11">惠州11仓</option>
                            <option value="huizhou12">惠州12仓</option>
                            <option value="external">外包</option>
            </Select>
                    </div>
                    <div className="w-40">
            <label className="block text-sm text-[#94a3b8] mb-2 font-medium">周次</label>
            <Input
                            placeholder="如: 2024-W10"
                            value={filters.weekNumber}
                            onChange={(e) => setFilters({ ...filters, weekNumber: e.target.value })}
            />
                    </div>
                    <Button onClick={fetchProjects}>筛选</Button>
        </div>
            </Card>

            {/* 项目表格 */}
            <Card glow>
        <div className="overflow-x-auto">
                    <table className="tech-table">
            <thead>
                            <tr>
                <th>合同号</th>
                <th>区域</th>
                <th>工序名称</th>
                <th>当前阶段</th>
                <th>机装完成</th>
                <th>调试完成</th>
                <th>满足发货</th>
                <th>计划发货</th>
                            </tr>
            </thead>
            <tbody>
                            {isLoading ? (
                <tr>
                                    <td colSpan={8} className="py-8 text-center text-[#64748b]">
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
                                    <td colSpan={8} className="py-8 text-center text-[#64748b]">
                    <div className="text-4xl mb-2">📭</div>
                    暂无项目数据
                                    </td>
                </tr>
                            ) : (
                filteredProjects.map((project) => (
                                    <tr key={project.id}>
                    <td className="font-medium text-[#00d4ff]">
                                            {project.contract_no}
                    </td>
                    <td>{project.region}</td>
                    <td>{project.process_name}</td>
                    <td>{getStageBadge(project.current_stage)}</td>
                    <td className="text-[#64748b]">{project.machine_install_end || '-'}</td>
                    <td className="text-[#64748b]">{project.debug_end || '-'}</td>
                    <td className="text-[#64748b]">{project.ship_ready_date || '-'}</td>
                    <td className="text-[#64748b]">{project.ship_plan_date || '-'}</td>
                                    </tr>
                ))
                            )}
            </tbody>
                    </table>
        </div>
        
        {/* 分页信息 */}
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-[rgba(255,255,255,0.08)]">
                    <span className="text-sm text-[#64748b]">
            共 <span className="text-white font-medium">{filteredProjects.length}</span> 条记录
                    </span>
                    <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled>
                            上一页
            </Button>
            <Button variant="secondary" size="sm" disabled>
                            下一页
            </Button>
                    </div>
        </div>
            </Card>
    </div>
    );
}

export default Projects;
