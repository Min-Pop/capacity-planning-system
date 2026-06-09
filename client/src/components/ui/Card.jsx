import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * 合并 Tailwind 类名的工具函数
 */
function cn(...inputs) {
    return twMerge(clsx(inputs));
}

/**
 * Card 组件 - 科技风格卡片容器
 */
export function Card({ 
    children, 
    className,
    title,
    icon,
    actions,
    glow = false,
    variant = 'default'
}) {
    const variants = {
    default: 'card',
    primary: 'card border-tech-blue',
    secondary: 'card border-[rgba(255,255,255,0.15)] bg-[rgba(255,255,255,0.03)]',
    success: 'card border-tech-green',
    warning: 'card border-tech-yellow',
    danger: 'card border-tech-red',
    accent: 'card border-tech-purple',
    };

    return (
    <div className={cn(variants[variant], glow && 'hover-lift', className)}>
            {(title || actions) && (
        <div className="card-header">
                    <div className="flex items-center gap-3">
            {icon && (
                            <span className="w-8 h-8 flex items-center justify-center rounded-lg bg-gradient-to-br from-[rgba(0,212,255,0.15)] to-[rgba(124,58,237,0.15)] text-lg">
                {icon}
                            </span>
            )}
            {title && <span className="text-sm font-semibold text-white">{title}</span>}
                    </div>
                    {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
            )}
            <div className="card-body">{children}</div>
    </div>
    );
}

/**
 * StatCard 组件 - 科技风格统计卡片
 */
export function StatCard({ 
    title, 
    value, 
    change, 
    isPositive = true,
    variant = 'blue',
    icon = null,
    subValue = null
}) {
    const variantStyles = {
    blue: {
            border: 'border-t-[#00d4ff]',
            glow: 'hover:shadow-[0_0_20px_rgba(0,212,255,0.3)]',
            iconBg: 'from-[rgba(0,212,255,0.15)] to-[rgba(0,212,255,0.05)]',
            changeColor: isPositive ? 'text-[#00ff88]' : 'text-[#ff3366]'
    },
    green: {
            border: 'border-t-[#00ff88]',
            glow: 'hover:shadow-[0_0_20px_rgba(0,255,136,0.3)]',
            iconBg: 'from-[rgba(0,255,136,0.15)] to-[rgba(0,255,136,0.05)]',
            changeColor: isPositive ? 'text-[#00ff88]' : 'text-[#ff3366]'
    },
    yellow: {
            border: 'border-t-[#f59e0b]',
            glow: 'hover:shadow-[0_0_20px_rgba(245,158,11,0.3)]',
            iconBg: 'from-[rgba(245,158,11,0.15)] to-[rgba(245,158,11,0.05)]',
            changeColor: isPositive ? 'text-[#00ff88]' : 'text-[#ff3366]'
    },
    red: {
            border: 'border-t-[#ff3366]',
            glow: 'hover:shadow-[0_0_20px_rgba(255,51,102,0.3)]',
            iconBg: 'from-[rgba(255,51,102,0.15)] to-[rgba(255,51,102,0.05)]',
            changeColor: isPositive ? 'text-[#00ff88]' : 'text-[#ff3366]'
    },
    purple: {
            border: 'border-t-[#7c3aed]',
            glow: 'hover:shadow-[0_0_20px_rgba(124,58,237,0.3)]',
            iconBg: 'from-[rgba(124,58,237,0.15)] to-[rgba(124,58,237,0.05)]',
            changeColor: isPositive ? 'text-[#00ff88]' : 'text-[#ff3366]'
    }
    };

    const style = variantStyles[variant];

    return (
    <div className={cn(
            'stat-card',
            'border-t-[3px]',
            style.border,
            style.glow
    )}>
            <div className="flex items-start justify-between">
        <div>
                    <div className="text-sm text-[#94a3b8] mb-1">{title}</div>
                    <div className="text-3xl font-bold text-white text-glow">{value}</div>
                    {change && (
            <div className={cn('text-sm mt-2 flex items-center gap-1', style.changeColor)}>
                            <span>{isPositive ? '↑' : '↓'}</span>
                            <span>{change}</span>
            </div>
                    )}
                    {subValue && (
            <div className="text-xs text-[#64748b] mt-1">{subValue}</div>
                    )}
        </div>
        {icon && (
                    <div className={cn(
            'w-12 h-12 rounded-xl flex items-center justify-center text-2xl',
            'bg-gradient-to-br',
            style.iconBg
                    )}>
            {icon}
                    </div>
        )}
            </div>
    </div>
    );
}

/**
 * Button 组件 - 科技风格按钮
 */
export function Button({ 
    children, 
    variant = 'primary', 
    size = 'md',
    className,
    ...props 
}) {
    const variants = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    success: 'btn-success',
    danger: 'btn-danger',
    };
    
    const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
    };
    
    return (
    <button 
            className={cn('btn', variants[variant], sizes[size], className)}
            {...props}
    >
            {children}
    </button>
    );
}

/**
 * Input 组件 - 科技风格输入框
 */
export function Input({ className, ...props }) {
    return (
    <input 
            className={cn('input', className)}
            {...props}
    />
    );
}

/**
 * Select 组件 - 科技风格选择框
 */
export function Select({ className, children, ...props }) {
    return (
    <select className={cn('input select', className)} {...props}>
            {children}
    </select>
    );
}

/**
 * MultiSelect 组件 - 可搜索多选筛选器（纵向列表）
 * 支持：输入搜索实时过滤、多选、全选、清空、点击外部关闭
 */
export function MultiSelect({ 
    label, 
    options = [], 
    value = [], 
    onChange,
    placeholder = '请选择...',
    className 
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [menuStyle, setMenuStyle] = useState(null);
    const containerRef = useRef(null);
    const menuRef = useRef(null);
    const searchInputRef = useRef(null);

    useEffect(() => {
    if (!isOpen) {
            setMenuStyle(null);
            return undefined;
    }

    const updateMenuPosition = () => {
            const trigger = containerRef.current?.querySelector('button');
            if (!trigger) return;
            const rect = trigger.getBoundingClientRect();
            setMenuStyle({
        position: 'fixed',
        top: rect.bottom + 4,
        left: rect.left,
        width: Math.max(rect.width, 220),
        zIndex: 10000
            });
    };

    updateMenuPosition();
    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('scroll', updateMenuPosition, true);
    return () => {
            window.removeEventListener('resize', updateMenuPosition);
            window.removeEventListener('scroll', updateMenuPosition, true);
    };
    }, [isOpen]);
    
    // 点击外部关闭
    useEffect(() => {
    const handleClickOutside = (e) => {
            const clickedTrigger = containerRef.current?.contains(e.target);
            const clickedMenu = menuRef.current?.contains(e.target);
            if (!clickedTrigger && !clickedMenu) {
        setIsOpen(false);
        setSearchText('');
            }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);
    
    // 打开下拉时聚焦搜索框
    useEffect(() => {
        if (isOpen && searchInputRef.current) {
            setTimeout(() => searchInputRef.current.focus(), 10);
        }
    }, [isOpen]);
    
    const handleToggleOption = (optionValue) => {
    const newValue = value.includes(optionValue)
            ? value.filter(v => v !== optionValue)
            : [...value, optionValue];
    onChange?.(newValue);
    };
    
    const handleSelectAll = () => {
    onChange?.(options.map(o => o.value));
    };
    
    const handleClearAll = () => {
    onChange?.([]);
    };
    
    const displayText = value.length === 0 
    ? placeholder 
    : value.length === options.length 
            ? '全部'
            : value.length === 1
        ? options.find(o => o.value === value[0])?.label
        : `已选 ${value.length} 项`;
    
    // 搜索过滤：已选项始终显示，未选项按搜索文本过滤
    const filteredOptions = options.map(option => {
        const isSelected = value.includes(option.value);
        const normalizedSearch = String(searchText).toLocaleLowerCase();
        const matchesSearch = !normalizedSearch ||
            String(option.label ?? '').toLocaleLowerCase().includes(normalizedSearch) ||
            String(option.value ?? '').toLocaleLowerCase().includes(normalizedSearch);
        return { ...option, isSelected, matchesSearch, visible: isSelected || matchesSearch };
    });
    
    // 排序：已选项在前，未选项在后
    const sortedOptions = [...filteredOptions].sort((a, b) => {
        if (a.isSelected && !b.isSelected) return -1;
        if (!a.isSelected && b.isSelected) return 1;
        return 0;
    });
    
    const visibleOptions = sortedOptions.filter(o => o.visible);
    
    return (
    <div ref={containerRef} className={cn('relative', isOpen && 'z-[100]', className)}>
            <label className="block text-sm text-[#94a3b8] mb-2 font-medium">{label}</label>
            
            {/* 触发按钮 */}
            <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
                    'w-full px-3 py-2 text-left text-sm rounded-lg border transition-all',
                    'bg-[rgba(0,0,0,0.3)] border-[rgba(255,255,255,0.1)]',
                    'hover:border-[rgba(0,212,255,0.3)] focus:border-[rgba(0,212,255,0.5)]',
                    'flex items-center justify-between',
                    isOpen && 'border-[rgba(0,212,255,0.5)]'
        )}
            >
        <span className={value.length === 0 ? 'text-[#64748b]' : 'text-white'}>
                    {displayText}
        </span>
        <span className="text-[#64748b]">{isOpen ? '▲' : '▼'}</span>
            </button>
            
            {/* 下拉面板 - 使用 fixed 定位避免被父容器裁剪，提高 z-index */}
            {isOpen && menuStyle && createPortal(
        <div
            ref={menuRef}
            className="py-2 rounded-lg border border-[rgba(0,212,255,0.2)] bg-[#1a1f3a] shadow-[0_4px_20px_rgba(0,0,0,0.5)] max-h-72 overflow-y-auto"
            style={menuStyle}
        >
                    {/* 搜索输入框 */}
                    <div className="px-3 pb-2 mb-2 border-b border-[rgba(255,255,255,0.05)]">
                        <div className="relative">
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                                placeholder="输入关键词搜索..."
                                className={cn(
                                    'w-full px-3 py-1.5 pr-7 text-sm rounded-md border transition-all',
                                    'bg-[rgba(0,0,0,0.3)] border-[rgba(255,255,255,0.1)] text-white',
                                    'placeholder:text-[#475569]',
                                    'focus:outline-none focus:border-[rgba(0,212,255,0.5)]'
                                )}
                                onClick={(e) => e.stopPropagation()}
                            />
                            {searchText && (
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); setSearchText(''); searchInputRef.current?.focus(); }}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#94a3b8] text-xs"
                                >
                                    ✕
                                </button>
                            )}
                        </div>
                    </div>
                    {/* 操作按钮 */}
                    <div className="flex gap-2 px-3 pb-2 mb-2 border-b border-[rgba(255,255,255,0.05)]">
            <button
                            type="button"
                            onClick={handleSelectAll}
                            className="text-xs text-[#00d4ff] hover:text-[#66e5ff] transition-colors"
            >
                            全选
            </button>
            <span className="text-[#475569]">|</span>
            <button
                            type="button"
                            onClick={handleClearAll}
                            className="text-xs text-[#64748b] hover:text-[#94a3b8] transition-colors"
            >
                            清空
            </button>
            <span className="text-[#475569]">|</span>
            <span className="text-xs text-[#475569]">
                已选 {value.length}/{options.length}
            </span>
                    </div>
                    
                    {/* 纵向选项列表 */}
                    <div className="flex flex-col">
            {visibleOptions.length > 0 ? visibleOptions.map((option) => {
                            const isSelected = option.isSelected;
                            return (
                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => handleToggleOption(option.value)}
                                    className={cn(
                    'px-3 py-2 text-left text-sm flex items-center gap-2 transition-all',
                    'hover:bg-[rgba(0,212,255,0.05)]',
                    isSelected ? 'text-[#00d4ff]' : 'text-[#94a3b8]'
                                    )}
                >
                                    <span className={cn(
                    'w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0',
                    isSelected 
                                            ? 'bg-[#00d4ff] border-[#00d4ff]' 
                                            : 'border-[rgba(255,255,255,0.2)]'
                                    )}>
                    {isSelected && <span className="text-[#0a0e1a] text-xs">✓</span>}
                                    </span>
                                    <span className="truncate">{option.label}</span>
                </button>
                            );
            }) : (
                            <div className="px-3 py-4 text-sm text-[#64748b] text-center">
                                无匹配选项
                            </div>
                        )}
                    </div>
        </div>,
                document.body
            )}
    </div>
    );
}

/**
 * TimeToggle 组件 - 时间范围切换
 */
export function TimeToggle({ value, onChange, options = [] }) {
    const defaultOptions = [
    { value: 'monthly', label: '月度' },
    { value: 'weekly', label: '周度' },
    ];
    
    const opts = options.length > 0 ? options : defaultOptions;
    
    return (
    <div className="time-toggle">
            {opts.map((opt) => (
        <button
                    key={opt.value}
                    onClick={() => onChange?.(opt.value)}
                    className={value === opt.value ? 'active' : ''}
        >
                    {opt.label}
        </button>
            ))}
    </div>
    );
}

/**
 * Badge 组件 - 科技风格标签
 */
export function Badge({ 
    children, 
    variant = 'primary',
    className 
}) {
    const variants = {
    primary: 'badge badge-primary',
    success: 'badge badge-success',
    warning: 'badge badge-warning',
    danger: 'badge badge-danger',
    };
    
    return (
    <span className={cn(variants[variant], className)}>
            {children}
    </span>
    );
}

export default Card;
