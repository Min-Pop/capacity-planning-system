/**
 * 系统配置常量
 * @module system
 */

/** 文件上传配置 */
const UPLOAD_CONFIG = {
    MAX_FILE_SIZE: 50 * 1024 * 1024,
    ALLOWED_TYPES: ['.xlsx', '.xls'],
    ALLOWED_MIME_TYPES: [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
    ],
};

/** 分页选项 */
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

/** 时间范围选项 */
const TIME_RANGE_OPTIONS = [
    { value: 3, label: '近3个月' },
    { value: 6, label: '近6个月' },
    { value: 12, label: '近12个月' },
    { value: 24, label: '近24个月' },
];

/** 日期格式 */
const DATE_FORMAT = {
    STANDARD: 'YYYY-MM-DD',
    WITH_TIME: 'YYYY-MM-DD HH:mm:ss',
    MONTH: 'YYYY-MM',
    WEEK: 'YYYY-Www',
    DISPLAY: 'YYYY年MM月DD日',
};

module.exports = {
    UPLOAD_CONFIG,
    PAGE_SIZE_OPTIONS,
    TIME_RANGE_OPTIONS,
    DATE_FORMAT,
};
