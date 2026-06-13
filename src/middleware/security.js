/**
 * 安全中间件
 * 提供安全头部和限流功能
 */

// 安全头部中间件
function securityHeaders(req, res, next) {
    // 防止点击劫持
    res.setHeader('X-Frame-Options', 'DENY');
    // 防止 MIME 类型嗅探
    res.setHeader('X-Content-Type-Options', 'nosniff');
    // XSS 保护
    res.setHeader('X-XSS-Protection', '1; mode=block');
    // 强制 HTTPS
    if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    // 内容安全策略 - 开发阶段放宽限制
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' cdn.jsdelivr.net unpkg.com; style-src 'self' 'unsafe-inline' cdn.jsdelivr.net fonts.googleapis.com; img-src 'self' data: blob:; font-src 'self' cdn.jsdelivr.net fonts.gstatic.com; connect-src 'self' localhost:* 127.0.0.1:*;");
    // 限制 referrer 信息
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
}

// 简单的内存限流器
const requestStore = new Map();

// 限流配置
const RATE_LIMIT = {
    windowMs: 60 * 1000, // 1分钟窗口
    maxRequests: 1000,   // 每分钟最多1000个请求（测试时放宽）
    skipSuccessfulRequests: false
};

function rateLimiter(req, res, next) {
    const key = req.ip || req.connection.remoteAddress || 'unknown';
    const now = Date.now();
    
    // 获取或创建请求记录
    let record = requestStore.get(key);
    if (!record) {
        record = {
            count: 0,
            resetTime: now + RATE_LIMIT.windowMs,
            requests: []
        };
        requestStore.set(key, record);
    }
    
    // 清理过期记录
    if (now > record.resetTime) {
        record.count = 0;
        record.resetTime = now + RATE_LIMIT.windowMs;
        record.requests = [];
    }
    
    // 检查是否超过限制
    if (record.count >= RATE_LIMIT.maxRequests) {
        return res.status(429).json({
            success: false,
            message: '请求过于频繁，请稍后再试'
        });
    }
    
    // 增加计数
    record.count++;
    record.requests.push(now);
    
    // 设置响应头
    res.setHeader('X-RateLimit-Limit', RATE_LIMIT.maxRequests);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, RATE_LIMIT.maxRequests - record.count));
    res.setHeader('X-RateLimit-Reset', record.resetTime);
    
    next();
}

module.exports = {
    securityHeaders,
    rateLimiter
};
