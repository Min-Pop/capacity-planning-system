/**
 * 错误处理中间件
 */

// 全局错误处理
function errorHandler(err, req, res, next) {
    console.error('Error:', err);

    // 判断错误类型
    if (err.name === 'ValidationError') {
        return res.status(400).json({
            success: false,
            message: '参数验证失败: ' + err.message
        });
    }

    if (err.code === 'SQLITE_CONSTRAINT') {
        return res.status(409).json({
            success: false,
            message: '数据冲突: 违反唯一性约束'
        });
    }

    if (err.code === 'SQLITE_ERROR') {
        return res.status(500).json({
            success: false,
            message: process.env.NODE_ENV === 'development' ? '数据库错误: ' + err.message : '数据库操作失败'
        });
    }

    // 默认错误响应
    res.status(err.status || 500).json({
        success: false,
        message: process.env.NODE_ENV === 'development' ? '服务器错误: ' + err.message : '服务器内部错误'
    });
}

// 404 处理
function notFoundHandler(req, res) {
    res.status(404).json({
        success: false,
        message: '路径 ' + req.path + ' 不存在'
    });
}

// 异步错误包装器
function asyncHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}

module.exports = {
    errorHandler,
    notFoundHandler,
    asyncHandler
};
