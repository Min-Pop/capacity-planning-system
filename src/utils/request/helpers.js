/**
 * Request helpers
 * @module helpers
 */

const { API_CONFIG, HTTP_STATUS, ERROR_MESSAGES } = require('../../constants');

/**
 * Get stored token
 * @returns {string|null}
 */
function getToken() {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(API_CONFIG.TOKEN_KEY);
}

/**
 * Get API base URL
 * @returns {string}
 */
function getBaseURL() {
    if (typeof window === 'undefined') return API_CONFIG.DEFAULT_BASE_URL;
    return localStorage.getItem(API_CONFIG.BASE_URL_KEY) || API_CONFIG.DEFAULT_BASE_URL;
}

/**
 * Build full URL
 * @param {string} path
 * @returns {string}
 */
function buildURL(path) {
    const baseURL = getBaseURL().replace(/\/$/, '');
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return baseURL + cleanPath;
}

/**
 * Get default headers
 * @returns {Object}
 */
function getDefaultHeaders() {
    return {
        'Content-Type': 'application/json',
        Accept: 'application/json',
    };
}

/**
 * Handle HTTP error
 * @param {Response} response
 */
async function handleHttpError(response) {
    const { status } = response;
    let message = '';

    try {
        const data = await response.json();
        message = data.error || data.message || '';
    } catch {
        message = '';
    }

    switch (status) {
        case HTTP_STATUS.UNAUTHORIZED:
            message = message || ERROR_MESSAGES.AUTH.TOKEN_EXPIRED;
            break;
        case HTTP_STATUS.FORBIDDEN:
            message = message || ERROR_MESSAGES.AUTH.FORBIDDEN;
            break;
        case HTTP_STATUS.NOT_FOUND:
            message = message || ERROR_MESSAGES.DATA.NOT_FOUND;
            break;
        case HTTP_STATUS.BAD_REQUEST:
            message = message || ERROR_MESSAGES.DATA.INVALID;
            break;
        case HTTP_STATUS.INTERNAL_ERROR:
            message = message || ERROR_MESSAGES.NETWORK.SERVER_ERROR;
            break;
        default:
            message = message || `HTTP ${status} 错误`;
    }

    throw new Error(message);
}

module.exports = {
    getToken,
    getBaseURL,
    buildURL,
    getDefaultHeaders,
    handleHttpError,
};
