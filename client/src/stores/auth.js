import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { apiClient } from '../config/api';

/**
 * Auth Store - 认证状态管理
 */
export const useAuthStore = create(
    persist(
    (set, get) => ({
            // 状态
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            error: null,
            hasHydrated: false,

            /**
       * 登录
       * @param {string} username - 用户名
       * @param {string} password - 密码
       */
            login: async (username, password) => {
        set({ isLoading: true, error: null });
        
        try {
                    const response = await apiClient.post('/auth/login', {
            username,
            password
                    });
                    
                    const { user, token } = response.data.data;
                    
                    // 设置 API 客户端默认 headers
                    apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
                    
                    set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false
                    });
                    
                    return { success: true };
        } catch (error) {
                    set({
            error: error.response?.data?.error || '登录失败',
            isLoading: false
                    });
                    return { success: false, error: error.response?.data?.error };
        }
            },

            /**
       * 登出
       */
            logout: () => {
        // 清除 API 客户端 headers
        delete apiClient.defaults.headers.common['Authorization'];
        
        set({
                    user: null,
                    token: null,
                    isAuthenticated: false,
                    error: null
        });
            },

            /**
       * 更新用户信息
       * @param {Object} updates - 更新的字段
       */
            updateUser: (updates) => {
        set(state => ({
                    user: { ...state.user, ...updates }
        }));
            },

            /**
       * 清除错误
       */
            clearError: () => set({ error: null }),

            /**
       * 设置 hydration 状态
       * @param {boolean} value - hydration 完成状态
       */
            setHasHydrated: (value) => set({ hasHydrated: value })
    }),
    {
            name: 'auth-storage', // localStorage key
            partialize: (state) => ({ 
        user: state.user, 
        token: state.token, 
        isAuthenticated: state.isAuthenticated 
            }),
            onRehydrateStorage: () => (state, error) => {
        if (state?.token) {
                    apiClient.defaults.headers.common['Authorization'] = `Bearer ${state.token}`;
        }
        // 标记 hydration 完成，让需要认证的请求知道 token 已恢复
        useAuthStore.getState().setHasHydrated(true);
            }
    }
    )
);

// 初始化时设置 token（处理非持久化场景）
const token = useAuthStore.getState().token;
if (token) {
    apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}
