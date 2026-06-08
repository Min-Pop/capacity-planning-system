import { Outlet } from 'react-router-dom';
import { Header } from './Header';

/**
 * Layout 组件 - 科技风格页面布局容器
 */
export function Layout() {
    return (
    <div className="min-h-screen grid-bg">
            <Header />
            <main className="p-4 md:p-6">
        <Outlet />
            </main>
    </div>
    );
}

export default Layout;
