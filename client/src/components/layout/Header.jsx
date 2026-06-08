import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth';

// 导航项配置
const navItems = [
    { path: '/', label: '看板', icon: '📊' },
    { path: '/delivery-plan', label: '交付计划', icon: '📋' },
    { path: '/import', label: '导入', icon: '📥' },
    { path: '/machine-types', label: '机型', icon: '⚙️' },
    { path: '/manpower', label: '人力', icon: '👥' },
    { path: '/weekly-report', label: '周报', icon: '📈' },
];

/**
 * Header 组件 - 科技风格顶部导航栏
 */
export function Header() {
    const location = useLocation();
    const { user, logout } = useAuthStore();
    
    return (
    <header className="sticky top-0 z-50 glass border-b border-[rgba(0,212,255,0.1)]">
            <div className="min-h-[4rem] px-4 md:px-6 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {/* Logo */}
        <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[rgba(0,212,255,0.2)] to-[rgba(124,58,237,0.2)] flex items-center justify-center border border-[rgba(0,212,255,0.2)]">
            <span className="text-2xl">⚡</span>
                    </div>
                    <div>
            <span className="text-lg font-bold text-gradient">产能规划系统</span>
            <div className="hidden sm:block text-[10px] text-[#64748b] tracking-wider uppercase">Capacity Planning System</div>
                    </div>
        </div>

        {/* Navigation */}
        <nav className="flex flex-wrap gap-1 order-3 md:order-2">
                    {navItems.map(item => (
            <Link
                            key={item.path}
                            to={item.path}
                            className={`nav-item ${location.pathname === item.path ? 'active' : ''} px-2 py-1 text-xs sm:px-3 sm:py-1.5 sm:text-sm`}
            >
                            <span>{item.icon}</span>
                            <span className="hidden sm:inline">{item.label}</span>
            </Link>
                    ))}
        </nav>

        {/* User */}
        <div className="flex items-center gap-2 md:gap-4 order-2 md:order-3">
                    <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[rgba(0,212,255,0.2)] to-[rgba(124,58,237,0.2)] flex items-center justify-center text-sm border border-[rgba(0,212,255,0.2)]">
                            {user?.name?.charAt(0) || user?.username?.charAt(0) || 'U'}
            </div>
            <span className="hidden md:inline text-[#94a3b8] text-sm">{user?.name || user?.username}</span>
                    </div>
                    <button
            onClick={logout}
            className="px-3 py-1.5 text-sm text-[#94a3b8] hover:text-white hover:bg-[rgba(255,51,102,0.1)] rounded-lg transition-all border border-transparent hover:border-[rgba(255,51,102,0.3)]"
                    >
            退出
                    </button>
        </div>
            </div>
    </header>
    );
}

export default Header;
