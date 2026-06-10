import axios from 'axios';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export const apiClient = axios.create({
    baseURL: API_BASE_URL,
});

export function clearExpiredAuth() {
    localStorage.removeItem('auth-storage');
    delete apiClient.defaults.headers.common.Authorization;
}

apiClient.interceptors.response.use(
    response => response,
    error => {
        const status = error.response?.status;
        const requestUrl = error.config?.url || '';
        const isAuthRequest = requestUrl.includes('/auth/login');

        if ((status === 401 || status === 403) && !isAuthRequest) {
            clearExpiredAuth();

            if (window.location.pathname !== '/login') {
                window.location.assign('/login');
            }
        }

        return Promise.reject(error);
    }
);
