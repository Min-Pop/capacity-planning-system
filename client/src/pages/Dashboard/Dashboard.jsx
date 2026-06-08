/**
 * Dashboard 主页面 - 减法重构版
 * 固定4个视图：总览 / 项目阶段 / 项目人力 / 场地负荷
 * 统一筛选栏 + 固定图表配置
 */

import { useState, useCallback } from 'react';
import { FilterBar } from './components/FilterBar';
import { OverviewView } from './views/OverviewView';
import { StageView } from './views/StageView';
import { ManpowerView } from './views/ManpowerView';
import { SpaceView } from './views/SpaceView';

const VIEW_TABS = [
    { id: 'overview', name: '总览' },
    { id: 'stage', name: '项目阶段' },
    { id: 'manpower', name: '项目人力' },
    { id: 'space', name: '场地负荷' }
];

/**
 * Dashboard 内容组件
 */
function DashboardContent() {
    const [currentView, setCurrentView] = useState('overview');
    const [refreshKey, setRefreshKey] = useState(0);
    const [lastUpdated, setLastUpdated] = useState(new Date().toLocaleString('zh-CN'));

    // 统一筛选状态 —— 所有视图共用
    const defaultTimeStart = (() => {
        const d = new Date();
        const offset = d.getTimezoneOffset() * 60000;
        return new Date(d.getTime() - offset).toISOString().slice(0, 10);
    })();

    const [filters, setFilters] = useState({
        base: 'all',
        customers: [],
        machineTypes: [],
        stages: [],
        weekNumber: 'latest',
        timeStart: defaultTimeStart,
        timeRange: '3m',
        interval: '10'
    });

    const handleRefresh = useCallback(() => {
        setRefreshKey(prev => prev + 1);
        setLastUpdated(new Date().toLocaleString('zh-CN'));
    }, []);

    const renderView = () => {
        switch (currentView) {
            case 'overview':
                return <OverviewView filters={filters} refreshKey={refreshKey} />;
            case 'stage':
                return <StageView filters={filters} refreshKey={refreshKey} />;
            case 'manpower':
                return <ManpowerView filters={filters} refreshKey={refreshKey} />;
            case 'space':
                return <SpaceView filters={filters} refreshKey={refreshKey} />;
            default:
                return <OverviewView filters={filters} refreshKey={refreshKey} />;
        }
    };

    return (
        <div className="min-h-screen">
            {/* 页面标题 */}
            <div className="glass border-b border-[rgba(0,212,255,0.1)] px-4 py-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-xl font-bold text-gradient">产能规划看板</h1>
                        <p className="text-sm text-[#64748b] mt-1">
                            固定视图 · 多维筛选 · 数据驱动决策
                        </p>
                    </div>
                    <div className="text-right text-sm text-[#64748b]">
                        <div>最后更新: {lastUpdated}</div>
                    </div>
                </div>
            </div>

            {/* 主内容区 */}
            <div className="p-4 space-y-4">
                {/* 视图 Tab 栏 */}
                <div className="flex items-center gap-2">
                    {VIEW_TABS.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setCurrentView(tab.id)}
                            className={`px-4 py-2 text-sm rounded-lg transition-all duration-200 border whitespace-nowrap ${
                                currentView === tab.id
                                    ? 'text-[#00d4ff] border-[rgba(0,212,255,0.3)] bg-[rgba(0,212,255,0.08)]'
                                    : 'bg-transparent text-[#94a3b8] border-transparent hover:text-white hover:bg-[rgba(255,255,255,0.03)]'
                            }`}
                        >
                            {tab.name}
                        </button>
                    ))}
                    <button
                        onClick={handleRefresh}
                        className="ml-auto px-3 py-2 text-sm text-[#64748b] hover:text-[#00d4ff] transition-colors rounded-lg hover:bg-[rgba(255,255,255,0.03)] flex items-center gap-2"
                    >
                        <span>🔄</span> 刷新
                    </button>
                </div>

                {/* 统一筛选栏 */}
                <FilterBar
                    values={filters}
                    onChange={setFilters}
                />

                {/* 视图内容 */}
                <div className="min-h-[600px]">
                    {renderView()}
                </div>
            </div>
        </div>
    );
}

/**
 * Dashboard 根组件
 */
export default function Dashboard() {
    return <DashboardContent />;
}
