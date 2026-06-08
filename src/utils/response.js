/**
 * 统一 API 响应格式
 */

/**
 * 成功响应
 * @param {Object} res - Express 响应对象
 * @param {*} data - 响应数据
 * @param {string} message - 成功消息
 * @param {number} statusCode - HTTP 状态码
 */
function success(res, data = null, message = '操作成功', statusCode = 200) {
    return res.status(statusCode).json({
        success: true,
        message,
        data,
        timestamp: new Date().toISOString()
    });
}

/**
 * 错误响应
 * @param {Object} res - Express 响应对象
 * @param {string} message - 错误消息
 * @param {number} statusCode - HTTP 状态码
 * @param {*} errors - 详细错误信息
 */
function error(res, message = '操作失败', statusCode = 400, errors = null) {
    const response = {
        success: false,
        message,
        timestamp: new Date().toISOString()
    };
    
    if (errors) {
        response.errors = errors;
    }
    
    return res.status(statusCode).json(response);
}

/**
 * 分页响应
 * @param {Object} res - Express 响应对象
 * @param {Array} items - 数据列表
 * @param {number} total - 总数
 * @param {number} page - 当前页
 * @param {number} limit - 每页数量
 */
function paginated(res, items, total, page, limit) {
    return res.status(200).json({
        success: true,
        data: {
            items,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        },
        timestamp: new Date().toISOString()
    });
}

module.exports = {
    success,
    error,
    paginated
};
