/**
 * API 相关常量
 * @module api
 */

/** API 基础配置 */
const API_CONFIG = {
    TIMEOUT: 30000,
    DEFAULT_PAGE_SIZE: 20,
    MAX_PAGE_SIZE: 100,
    TOKEN_KEY: 'auth_token',
    USER_KEY: 'user_info',
    REMEMBERED_USERNAME_KEY: 'remembered_username',
    BASE_URL_KEY: 'api_base_url',
    DEFAULT_BASE_URL: 'http://localhost:3004/api',
};

/** HTTP 状态码 */
const HTTP_STATUS = {
    OK: 200,
    CREATED: 201,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    INTERNAL_ERROR: 500,
};

/** API 端点路径 */
const API_ENDPOINTS = {
    AUTH: {
        LOGIN: '/auth/login',
        LOGOUT: '/auth/logout',
        PROFILE: '/auth/me',
        CHANGE_PASSWORD: '/auth/change-password',
    },
    PROJECTS: {
        LIST: '/projects',
        DETAIL: (id) => `/projects/${id}`,
        IMPORT: '/import/analyze',
        IMPORT_CONFIRM: '/import/confirm',
        IMPORT_HISTORY: '/import/history',
    },
    STATS: {
        PHASE: '/stats/phase',
        LOAD: '/stats/load',
        PROJECTS_BY_STAGE: '/stats/projects-by-stage',
        BASES: '/stats/bases',
    },
    MACHINE_TYPES: {
        LIST: '/machine-types',
        DETAIL: (id) => `/machine-types/${id}`,
    },
    MANPOWER: {
        LIST: '/manpower-config',
        ANALYSIS: '/manpower-config/analysis/load',
    },
    VIEWS: {
        LIST: '/views',
        DEFAULT: '/views/default',
        DETAIL: (id) => `/views/${id}`,
    },
    WEEKLY_REPORT: {
        LIST: '/weekly-reports',
        GENERATE: '/weekly-report/generate',
        EXPORT: (weekNumber) => `/export/weekly-report/${weekNumber}`,
    },
    EXPORT: {
        TEMPLATES: '/export/templates',
        EXCEL: '/export/excel',
    },
};

module.exports = {
    API_CONFIG,
    HTTP_STATUS,
    API_ENDPOINTS,
};
