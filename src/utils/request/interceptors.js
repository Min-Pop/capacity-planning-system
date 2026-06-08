/**
 * Request/Response Interceptors
 * @module interceptors
 */

/** @type {Array<Function>} */
const requestInterceptors = [];

/** @type {Array<Function>} */
const responseInterceptors = [];

/**
 * Add request interceptor
 * @param {Function} interceptor
 */
function addRequestInterceptor(interceptor) {
    requestInterceptors.push(interceptor);
}

/**
 * Add response interceptor
 * @param {Function} interceptor
 */
function addResponseInterceptor(interceptor) {
    responseInterceptors.push(interceptor);
}

/**
 * Remove request interceptor
 * @param {Function} interceptor
 */
function removeRequestInterceptor(interceptor) {
    const index = requestInterceptors.indexOf(interceptor);
    if (index > -1) {
        requestInterceptors.splice(index, 1);
    }
}

/**
 * Remove response interceptor
 * @param {Function} interceptor
 */
function removeResponseInterceptor(interceptor) {
    const index = responseInterceptors.indexOf(interceptor);
    if (index > -1) {
        responseInterceptors.splice(index, 1);
    }
}

/**
 * Run request interceptors
 * @param {string} url
 * @param {Object} options
 * @returns {Promise<Object>}
 */
async function runRequestInterceptors(url, options) {
    let result = options;
    for (const interceptor of requestInterceptors) {
        result = await interceptor(url, result);
    }
    return result;
}

/**
 * Run response interceptors
 * @param {Response} response
 * @returns {Promise<Response>}
 */
async function runResponseInterceptors(response) {
    let result = response;
    for (const interceptor of responseInterceptors) {
        result = await interceptor(result);
    }
    return result;
}

/**
 * Clear all interceptors
 */
function clearInterceptors() {
    requestInterceptors.length = 0;
    responseInterceptors.length = 0;
}

module.exports = {
    addRequestInterceptor,
    addResponseInterceptor,
    removeRequestInterceptor,
    removeResponseInterceptor,
    runRequestInterceptors,
    runResponseInterceptors,
    clearInterceptors,
};
