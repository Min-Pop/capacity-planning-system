import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Input } from '../components/ui/Card';
import { useAuthStore } from '../stores/auth';
import { clearExpiredAuth } from '../config/api';

/**
 * Login 页面 - 科技风格登录页
 */
export function Login() {
    const navigate = useNavigate();
    const { login, isLoading, error, clearError } = useAuthStore();
    
    const [formData, setFormData] = useState({
    username: '',
    password: ''
    });

    useEffect(() => {
    clearExpiredAuth();
    }, []);
    
    const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    
    const result = await login(formData.username, formData.password);
    
    if (result.success) {
            navigate('/dashboard');
    }
    };
    
    return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
            {/* 背景装饰 */}
            <div className="absolute inset-0 grid-bg" />
            
            {/* 发光球体装饰 */}
            <div className="absolute top-20 left-20 w-72 h-72 bg-[#00d4ff] rounded-full opacity-[0.03] blur-[100px]" />
            <div className="absolute bottom-20 right-20 w-96 h-96 bg-[#7c3aed] rounded-full opacity-[0.03] blur-[100px]" />
            
            {/* 扫描线效果 */}
            <div className="absolute inset-0 scan-line pointer-events-none" />
            
            <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-[rgba(0,212,255,0.2)] to-[rgba(124,58,237,0.2)] border border-[rgba(0,212,255,0.3)] mb-6 shadow-[0_0_40px_rgba(0,212,255,0.2)]">
            <span className="text-4xl">⚡</span>
                    </div>
                    <h1 className="text-3xl font-bold text-gradient mb-2">
            数据看板工具
                    </h1>
                    <p className="text-[#64748b] tracking-wider uppercase text-sm">
            Personal Dashboard Workspace
                    </p>
        </div>
        
        {/* 登录表单卡片 */}
        <div className="glass-card rounded-2xl p-8 border-glow">
                    <h2 className="text-xl font-semibold text-white mb-6 text-center">
            用户登录
                    </h2>
                    
                    <form onSubmit={handleSubmit} className="space-y-5">
            <div>
                            <label className="block text-sm text-[#94a3b8] mb-2 font-medium">
                用户名
                            </label>
                            <Input
                type="text"
                name="username"
                placeholder="请输入用户名"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                required
                className="h-12"
                            />
            </div>
            
            <div>
                            <label className="block text-sm text-[#94a3b8] mb-2 font-medium">
                密码
                            </label>
                            <Input
                type="password"
                name="password"
                placeholder="请输入密码"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
                className="h-12"
                            />
            </div>
            
            {error && (
                            <div className="error-message p-4 rounded-xl bg-[rgba(255,51,102,0.1)] border border-[rgba(255,51,102,0.2)] text-[#ff3366] text-sm">
                <div className="flex items-center gap-2">
                                    <span>⚠️</span>
                                    <span>{error}</span>
                </div>
                            </div>
            )}
            
            <Button 
                            type="submit" 
                            className="w-full h-12 text-base font-semibold"
                            disabled={isLoading}
            >
                            {isLoading ? (
                <span className="flex items-center gap-2">
                                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                    登录中...
                </span>
                            ) : '登 录'}
            </Button>
                    </form>
                    
                    {/* 演示账号 */}
                    <div className="mt-8 pt-6 border-t border-[rgba(255,255,255,0.08)]">
            <p className="text-xs text-[#64748b] text-center mb-4 uppercase tracking-wider">演示账号</p>
            <div className="grid grid-cols-2 gap-3">
                            <button 
                onClick={() => setFormData({ username: 'admin', password: '123456' })}
                className="p-3 rounded-xl bg-[rgba(0,212,255,0.05)] border border-[rgba(0,212,255,0.1)] hover:border-[rgba(0,212,255,0.3)] hover:bg-[rgba(0,212,255,0.1)] transition-all text-center group"
                            >
                <div className="text-sm text-[#00d4ff] font-medium mb-1 group-hover:text-glow">管理员</div>
                <div className="text-xs text-[#64748b]">admin / 123456</div>
                            </button>
                            <button 
                onClick={() => setFormData({ username: 'user', password: '123456' })}
                className="p-3 rounded-xl bg-[rgba(124,58,237,0.05)] border border-[rgba(124,58,237,0.1)] hover:border-[rgba(124,58,237,0.3)] hover:bg-[rgba(124,58,237,0.1)] transition-all text-center group"
                            >
                <div className="text-sm text-[#7c3aed] font-medium mb-1">普通用户</div>
                <div className="text-xs text-[#64748b]">user / 123456</div>
                            </button>
            </div>
                    </div>
        </div>
        
        {/* 版权 */}
        <p className="mt-8 text-center text-xs text-[#475569]">
                    © 2026 个人数据看板工具
        </p>
            </div>
    </div>
    );
}

export default Login;
