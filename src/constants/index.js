/**
 * 产能规划系统 - 全局常量定义
 * @description 统一导出所有常量模块
 */

const { API_CONFIG, HTTP_STATUS, API_ENDPOINTS } = require('./api');
const {
    PRODUCTION_STAGES,
    BASES,
    MACHINE_CATEGORIES,
    MACHINE_STATUSES,
    USER_ROLES,
    CHART_TYPES,
    EXPORT_TEMPLATES,
} = require('./business');
const { UPLOAD_CONFIG, PAGE_SIZE_OPTIONS, TIME_RANGE_OPTIONS, DATE_FORMAT } = require('./system');
const { ERROR_MESSAGES, SUCCESS_MESSAGES } = require('./messages');

module.exports = {
    // API
    API_CONFIG,
    HTTP_STATUS,
    API_ENDPOINTS,
    // Business
    PRODUCTION_STAGES,
    BASES,
    MACHINE_CATEGORIES,
    MACHINE_STATUSES,
    USER_ROLES,
    CHART_TYPES,
    EXPORT_TEMPLATES,
    // System
    UPLOAD_CONFIG,
    PAGE_SIZE_OPTIONS,
    TIME_RANGE_OPTIONS,
    DATE_FORMAT,
    // Messages
    ERROR_MESSAGES,
    SUCCESS_MESSAGES,
};
