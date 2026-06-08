/**
 * 消息常量
 * @module messages
 */

/** 错误消息 */
const ERROR_MESSAGES = {
    AUTH: {
        INVALID_CREDENTIALS: '用户名或密码错误',
        TOKEN_EXPIRED: '登录已过期，请重新登录',
        UNAUTHORIZED: '未授权访问',
        FORBIDDEN: '权限不足',
    },
    NETWORK: {
        TIMEOUT: '请求超时，请稍后重试',
        OFFLINE: '网络连接失败，请检查网络',
        SERVER_ERROR: '服务器错误，请稍后重试',
    },
    FILE: {
        TOO_LARGE: '文件大小超过限制',
        INVALID_TYPE: '不支持的文件类型',
        EMPTY: '文件内容为空',
    },
    DATA: {
        NOT_FOUND: '数据不存在',
        DUPLICATE: '数据已存在',
        INVALID: '数据格式错误',
    },
};

/** 成功消息 */
const SUCCESS_MESSAGES = {
    AUTH: {
        LOGIN: '登录成功',
        LOGOUT: '退出成功',
        PASSWORD_CHANGED: '密码修改成功',
    },
    CRUD: {
        CREATE: '创建成功',
        UPDATE: '更新成功',
        DELETE: '删除成功',
    },
    IMPORT: {
        UPLOAD: '上传成功',
        IMPORT: '导入成功',
        ANALYZE: '分析完成',
    },
    EXPORT: {
        EXPORT: '导出成功',
    },
};

module.exports = {
    ERROR_MESSAGES,
    SUCCESS_MESSAGES,
};
