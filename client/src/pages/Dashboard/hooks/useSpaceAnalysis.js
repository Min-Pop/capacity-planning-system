/**
 * 厂房空间分析数据 Hook
 */

import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../config/api.js';

// const API_BASE = 'http://localhost:3004/api';

export function useSpaceAnalysis({ year, base } = {}) {
    const [data, setData] = useState([]);
    const [config, setConfig] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [analysisRes, configRes] = await Promise.all([
                axios.get(`${API_BASE_URL}/space/analysis`, {
                    params: { year, base }
                }),
                axios.get(`${API_BASE_URL}/space/config`, {
                    params: { year }
                })
            ]);
            // space/analysis 返回 { data: { year, base, data: [...] } }
            setData(analysisRes.data?.data?.data || []);
            // space/config 返回 { data: [...] }
            setConfig(configRes.data?.data || []);
        } catch (err) {
            setError(err.message || '加载失败');
        } finally {
            setLoading(false);
        }
    }, [year, base]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    return { data, config, loading, error, refetch: fetchData };
}
