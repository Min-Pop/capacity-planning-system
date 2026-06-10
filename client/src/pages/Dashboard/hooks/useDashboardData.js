/**
 * Dashboard 数据获取 Hook
 * 统一管理看板数据的获取和缓存
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { apiClient } from '../../../config/api';
import { useAuthStore } from '../../../stores/auth';

const API_BASE = '/dashboard';
const STAGE_API_BASE = '/stage-manpower';

/**
 * 获取看板总览数据
 */
export function useOverview(filters = {}) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams(filters);
            const response = await apiClient.get(`${API_BASE}/data?${params}`);
            if (response.data.success) {
                setData(response.data.data);
            } else {
                setError(response.data.message || '获取看板概览失败');
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [JSON.stringify(filters)]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    return { data, loading, error, refetch: fetchData };
}

/**
 * 获取阶段统计数据
 */
export function useStageStats(filters = {}) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchData = useCallback(async () => {
        if (!filters.startDate || !filters.endDate) return;

        setLoading(true);
        try {
            const params = new URLSearchParams(filters);
            const response = await apiClient.get(`${STAGE_API_BASE}/stage-stats?${params}`);
            if (response.data.success) {
                setData(response.data.data);
            } else {
                setError(response.data.message);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [JSON.stringify(filters)]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    return { data, loading, error, refetch: fetchData };
}

/**
 * 获取人力分析数据
 * 支持 granularity: day | week | month
 */
export function useManpowerAnalysis(filters = {}) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // 订阅 store 的 hasHydrated，确保 token 已恢复
    const hasHydrated = useAuthStore(state => state.hasHydrated);
    const token = useAuthStore(state => state.token);

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams(filters);
            const response = await apiClient.get(`/manpower/analysis/load?${params}`);
            if (response.data.success) {
                setData(response.data.data);
            } else {
                setError(response.data.message);
            }
        } catch (err) {
            setError(err.response?.data?.message || err.message);
        } finally {
            setLoading(false);
        }
    }, [JSON.stringify(filters)]);

    useEffect(() => {
        // 等待 Zustand 完成 hydration 后再请求
        if (!hasHydrated) return;
        if (!token) {
            setError('未登录，请先登录');
            setLoading(false);
            return;
        }
        fetchData();
    }, [fetchData, hasHydrated, token]);

    return { data, loading, error, refetch: fetchData };
}

/**
 * 获取延期风险数据
 */
export function useDelayRisks(filters = {}) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams(filters);
            const response = await apiClient.get(`${API_BASE}/delay-risks?${params}`);
            if (response.data.success) {
                setData(response.data.data);
            } else {
                setError(response.data.message);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [JSON.stringify(filters)]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    return { data, loading, error, refetch: fetchData };
}

/**
 * 获取基地对比数据
 */
export function useBaseComparison(filters = {}) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams(filters);
            const response = await apiClient.get(`${API_BASE}/base-comparison?${params}`);
            if (response.data.success) {
                setData(response.data.data);
            } else {
                setError(response.data.message);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [JSON.stringify(filters)]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    return { data, loading, error, refetch: fetchData };
}

/**
 * 获取图表配置列表
 */
export function useChartConfigs() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchConfigs = async () => {
            try {
                const response = await apiClient.get(`${API_BASE}/chart-configs`);
                if (response.data.success) {
                    setData(response.data.data);
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchConfigs();
    }, []);

    return { data, loading, error };
}

/**
 * 统一的数据刷新 Hook
 */
export function useDashboardRefresh() {
    const refreshCallbacks = useRef(new Set());

    const register = useCallback((callback) => {
        refreshCallbacks.current.add(callback);
        return () => refreshCallbacks.current.delete(callback);
    }, []);

    const refreshAll = useCallback(() => {
        refreshCallbacks.current.forEach(callback => callback());
    }, []);

    return { register, refreshAll };
}
