/**
 * HTTP Method shortcuts
 * @module methods
 */

const { request } = require('./core');

/**
 * GET request
 * @param {string} path
 * @param {Object} params
 * @param {Object} options
 * @returns {Promise<*>}
 */
function get(path, params, options = {}) {
    let url = path;
    if (params && Object.keys(params).length > 0) {
        const searchParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                searchParams.append(key, String(value));
            }
        });
        const queryString = searchParams.toString();
        if (queryString) {
            url = `${path}?${queryString}`;
        }
    }
    return request(url, { ...options, method: 'GET' });
}

/**
 * POST request
 * @param {string} path
 * @param {*} body
 * @param {Object} options
 * @returns {Promise<*>}
 */
function post(path, body, options = {}) {
    return request(path, { ...options, method: 'POST', body });
}

/**
 * PUT request
 * @param {string} path
 * @param {*} body
 * @param {Object} options
 * @returns {Promise<*>}
 */
function put(path, body, options = {}) {
    return request(path, { ...options, method: 'PUT', body });
}

/**
 * PATCH request
 * @param {string} path
 * @param {*} body
 * @param {Object} options
 * @returns {Promise<*>}
 */
function patch(path, body, options = {}) {
    return request(path, { ...options, method: 'PATCH', body });
}

/**
 * DELETE request
 * @param {string} path
 * @param {Object} options
 * @returns {Promise<*>}
 */
function del(path, options = {}) {
    return request(path, { ...options, method: 'DELETE' });
}

module.exports = {
    get,
    post,
    put,
    patch,
    del,
};
