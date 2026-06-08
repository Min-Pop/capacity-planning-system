/**
 * Core request functionality
 * @module core
 */

const { API_CONFIG, ERROR_MESSAGES } = require('../../constants');
const { runRequestInterceptors, runResponseInterceptors } = require('./interceptors');
const { getToken, buildURL, getDefaultHeaders, handleHttpError } = require('./helpers');

/**
 * Core request function
 * @param {string} path
 * @param {Object} options
 * @returns {Promise<*>}
 */
async function request(path, options = {}) {
    const {
        method = 'GET',
        body,
        headers: customHeaders = {},
        timeout = API_CONFIG.TIMEOUT,
        noAuth = false,
        noRedirect = false,
        responseType = 'json',
    } = options;

    const url = buildURL(path);
    const headers = getDefaultHeaders();

    if (!noAuth) {
        const token = getToken();
        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }
    }

    Object.assign(headers, customHeaders);

    let requestBody;
    if (body) {
        if (body instanceof FormData) {
            delete headers['Content-Type'];
            requestBody = body;
        } else if (typeof body === 'object') {
            requestBody = JSON.stringify(body);
        } else {
            requestBody = String(body);
        }
    }

    let fetchOptions = { method, headers, body: requestBody };
    fetchOptions = await runRequestInterceptors(url, fetchOptions);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
        let response = await fetch(url, {
            ...fetchOptions,
            signal: controller.signal,
        });

        clearTimeout(timeoutId);
        response = await runResponseInterceptors(response);

        if (!response.ok) {
            if (response.status === 401 && !noRedirect) {
                localStorage.removeItem(API_CONFIG.TOKEN_KEY);
                localStorage.removeItem(API_CONFIG.USER_KEY);
                window.location.href = '/login';
            }
            await handleHttpError(response);
        }

        if (responseType === 'blob') return await response.blob();
        if (responseType === 'text') return await response.text();

        const data = await response.json();
        if (!data.success) {
            throw new Error(data.error || data.message || '请求失败');
        }
        return data.data;
    } catch (error) {
        clearTimeout(timeoutId);

        if (error instanceof DOMException && error.name === 'AbortError') {
            throw new Error(ERROR_MESSAGES.NETWORK.TIMEOUT);
        }
        if (error instanceof TypeError && error.message.includes('fetch')) {
            throw new Error(ERROR_MESSAGES.NETWORK.OFFLINE);
        }
        throw error;
    }
}

// Re-export helpers for backward compatibility
const { getBaseURL } = require('./helpers');

module.exports = {
    request,
    buildURL,
    getBaseURL,
};
