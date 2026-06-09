import { create } from 'zustand';
import axios from 'axios';
import { useAuthStore } from './auth';
import { API_BASE_URL } from '../config/api.js';

// const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3004/api';

/**
 * Dashboard Store - 看板数据状态管理
 */
export const useDashboardStore = create((set, get) => ({
    // ========== 状态 ==========
    
    // 统计数据
    stats: {
    totalProjects: 0,
    monthlyShip: 0,
    avgLoad: 0,
    delayedProjects: 0
    },
    
    // 图表数据
    chartData: {
    capacity: null,
    manpower: null,
    gap: null,
    stageDistribution: null
    },
    
    // 项目列表
    projects: [],
    
    // 视图列表
    views: [],
    currentView: null,
    
    // 筛选条件
    filters: {
    base: 'all',        // 基地: all, huizhou, liyang
    timeRange: '12',    // 时间范围: 3, 6, 12 (月)
    weekNumber: null    // 周次
    },
    
    // UI 状态
    isLoading: false,
    error: null,

    // ========== Actions ==========
    
    /**
   * 设置筛选条件
   * @param {string} key - 筛选字段
   * @param {any} value - 筛选值
   */
    setFilter: (key, value) => {
    set(state => ({
            filters: { ...state.filters, [key]: value }
    }));
    // 自动刷新数据
    get().fetchDashboardData();
    },
    
    /**
   * 获取看板完整数据
   */
    fetchDashboardData: async () => {
    set({ isLoading: true, error: null });
    
    try {
            const { filters } = get();
            const params = new URLSearchParams();
            
            if (filters.base && filters.base !== 'all') {
        params.append('base', filters.base);
            }
            if (filters.weekNumber) {
        params.append('weekNumber', filters.weekNumber);
            }
            
            // 检查 token 是否已恢复（避免 401）
            const token = useAuthStore.getState().token;
            const requests = [
        axios.get(`${API_BASE_URL}/stats/phase?${params}`),
        axios.get(`${API_BASE_URL}/projects?${params}`)
            ];
            // views 需要认证，仅在 token 存在时请求
            if (token) {
        requests.push(axios.get(`${API_BASE_URL}/views`));
            }
            
            // 使用 allSettled 避免单个失败影响其他请求
            const results = await Promise.allSettled(requests);
            
            const statsRes = results[0];
            const projectsRes = results[1];
            const viewsRes = results[2];
            
            set({
        stats: statsRes.status === 'fulfilled' ? statsRes.value.data.data : get().stats,
        projects: projectsRes.status === 'fulfilled' ? projectsRes.value.data.data : get().projects,
        views: viewsRes?.status === 'fulfilled' ? viewsRes.value.data.data : get().views,
        isLoading: false
            });
    } catch (error) {
            set({
        error: error.response?.data?.error || '获取数据失败',
        isLoading: false
            });
    }
    },
    
    /**
   * 获取人力数据
   */
    fetchManpowerData: async () => {
    try {
            const { filters } = get();
            const params = new URLSearchParams();
            
            if (filters.base && filters.base !== 'all') {
        params.append('base', filters.base);
            }
            
            const response = await axios.get(`${API_BASE_URL}/manpower?${params}`);
            
            set(state => ({
        chartData: {
                    ...state.chartData,
                    manpower: response.data.data
        }
            }));
    } catch (error) {
            console.error('获取人力数据失败:', error);
    }
    },
    
    /**
   * 切换视图
   * @param {string} viewId - 视图ID
   */
    switchView: (viewId) => {
    const { views } = get();
    const view = views.find(v => v.id === viewId);
    if (view) {
            set({ currentView: view });
    }
    },
    
    /**
   * 保存视图
   * @param {Object} view - 视图配置
   */
    saveView: async (view) => {
    try {
            const response = await axios.post(`${API_BASE_URL}/views`, view);
            const newView = response.data.data;
            
            set(state => ({
        views: [...state.views, newView]
            }));
            
            return { success: true, data: newView };
    } catch (error) {
            return { 
        success: false, 
        error: error.response?.data?.error || '保存失败' 
            };
    }
    },
    
    /**
   * 更新视图
   * @param {string} viewId - 视图ID
   * @param {Object} updates - 更新内容
   */
    updateView: async (viewId, updates) => {
    try {
            const response = await axios.put(`${API_BASE_URL}/views/${viewId}`, updates);
            const updatedView = response.data.data;
            
            set(state => ({
        views: state.views.map(v => v.id === viewId ? updatedView : v),
        currentView: state.currentView?.id === viewId ? updatedView : state.currentView
            }));
            
            return { success: true };
    } catch (error) {
            return { 
        success: false, 
        error: error.response?.data?.error || '更新失败' 
            };
    }
    },
    
    /**
   * 删除视图
   * @param {string} viewId - 视图ID
   */
    deleteView: async (viewId) => {
    try {
            await axios.delete(`${API_BASE_URL}/views/${viewId}`);
            
            set(state => ({
        views: state.views.filter(v => v.id !== viewId),
        currentView: state.currentView?.id === viewId ? null : state.currentView
            }));
            
            return { success: true };
    } catch (error) {
            return { 
        success: false, 
        error: error.response?.data?.error || '删除失败' 
            };
    }
    },
    
    /**
   * 清除错误
   */
    clearError: () => set({ error: null })
}));
