/**
 * 简化图表卡片 - 纯展示，无配置/删除功能
 */

export function ChartCard({ title, icon = '📊', children, className = '' }) {
    return (
        <div className={`h-[380px] flex flex-col glass-card rounded-xl overflow-hidden ${className}`}>
            {/* 标题栏 - 固定高度 48px */}
            <div className="flex items-center gap-3 px-4 py-3 h-12 bg-[rgba(0,0,0,0.2)] border-b border-[rgba(255,255,255,0.05)] shrink-0">
                <span className="text-lg">{icon}</span>
                <h3 className="text-sm font-medium text-white truncate">{title}</h3>
            </div>
            {/* 内容 - 固定高度 328px，防止筛选时抖动 */}
            <div className="h-[328px] p-4 overflow-hidden bg-[rgba(10,14,26,0.4)] rounded-b-xl">
                {children}
            </div>
        </div>
    );
}

export default ChartCard;
