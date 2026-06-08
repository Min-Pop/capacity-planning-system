/**
 * HTTP Request Module
 * @description Unified HTTP request wrapper with interceptors
 */

const { request, buildURL, getBaseURL } = require('./core');
const {
    addRequestInterceptor,
    addResponseInterceptor,
    removeRequestInterceptor,
    removeResponseInterceptor,
} = require('./interceptors');
const { get, post, put, patch, del } = require('./methods');
const { upload } = require('./upload');

module.exports = {
    // Core
    request,
    buildURL,
    getBaseURL,
    // Methods
    get,
    post,
    put,
    patch,
    delete: del,
    // Upload
    upload,
    // Interceptors
    addRequestInterceptor,
    addResponseInterceptor,
    removeRequestInterceptor,
    removeResponseInterceptor,
};
