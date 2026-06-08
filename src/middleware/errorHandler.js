/**
 * 异步处理包装器
 * 自动捕获异步函数中的错误
 */
function asyncHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}

/**
 * 全局错误处理中间件
 */
function globalErrorHandler(err, req, res, next) {
    console.error('错误:', err);
    
    // 已知错误类型
    if (err.name === 'ValidationError') {
        return res.status(400).json({
            success: false,
            message: '数据验证失败',
            errors: err.errors
        });
    }
    
    if (err.name === 'UnauthorizedError') {
        return res.status(401).json({
            success: false,
            message: '未授权访问'
        });
    }
    
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({
            success: false,
            message: '无效的认证令牌'
        });
    }
    
    if (err.code === 'ENOENT') {
        return res.status(404).json({
            success: false,
            message: '请求的资源不存在'
        });
    }
    
    // 默认服务器错误
    const isDev = process.env.NODE_ENV === 'development';
    const statusCode = err.status || 500;
    res.status(statusCode).json({
        success: false,
        message: err.message || '服务器内部错误',
        ...(isDev && statusCode >= 500 && { error: err.message, stack: err.stack })
    });
}

/**
 * 404 处理
 */
function notFoundHandler(req, res) {
    res.status(404).json({
        success: false,
        message: '请求的资源不存在'
    });
}

module.exports = {
    asyncHandler,
    globalErrorHandler,
    notFoundHandler
};
