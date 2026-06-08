/**
 * 日志中间件
 */

// 请求日志
function requestLogger(req, res, next) {
    const start = Date.now();
    
    res.on('finish', () => {
        const duration = Date.now() - start;
        const timestamp = new Date().toISOString();
        const method = req.method.padEnd(6);
        const status = res.statusCode;
        const statusColor = status >= 400 ? '\x1b[31m' : status >= 300 ? '\x1b[33m' : '\x1b[32m';
        const resetColor = '\x1b[0m';
        
        console.log(
            `[${timestamp}] ${method} ${req.path} ${statusColor}${status}${resetColor} - ${duration}ms`
        );
    });
    
    next();
}

module.exports = {
    requestLogger
};
