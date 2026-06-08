/**
 * 错误监控和日志中间件
 * 记录应用错误和性能指标
 */

const logger = require('../utils/logger');

// 错误统计
const errorStats = {
  totalErrors: 0,
  errorsByType: new Map(),
  errorsByRoute: new Map(),
  recentErrors: [] // 最近 100 条错误
};

/**
 * 记录错误
 * @param {Error} error - 错误对象
 * @param {Object} req - 请求对象
 */
function recordError(error, req) {
  errorStats.totalErrors++;
  
  // 按类型统计
  const errorType = error.name || 'UnknownError';
  errorStats.errorsByType.set(errorType, (errorStats.errorsByType.get(errorType) || 0) + 1);
  
  // 按路由统计
  const route = req ? `${req.method} ${req.path}` : 'unknown';
  errorStats.errorsByRoute.set(route, (errorStats.errorsByRoute.get(route) || 0) + 1);
  
  // 记录最近错误
  const errorRecord = {
    timestamp: new Date().toISOString(),
    type: errorType,
    message: error.message,
    route: route,
    stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
  };
  
  errorStats.recentErrors.unshift(errorRecord);
  if (errorStats.recentErrors.length > 100) {
    errorStats.recentErrors.pop();
  }
  
  // 输出错误日志
  logger.error(`[Error] ${errorType}: ${error.message}`, {
    route: route,
    timestamp: errorRecord.timestamp
  });
}

/**
 * 错误监控中间件
 */
function errorMonitoring(err, req, res, next) {
  recordError(err, req);
  next(err);
}

/**
 * 性能监控中间件
 */
function performanceMonitoring(req, res, next) {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const route = `${req.method} ${req.path}`;
    
    // 慢请求警告（超过 1 秒）
    if (duration > 1000) {
      logger.warn(`[Slow Request] ${route} took ${duration}ms`);
    }
    
    // 错误状态码记录
    if (res.statusCode >= 400) {
      logger.warn(`[Error Response] ${route} - ${res.statusCode}`);
    }
  });
  
  next();
}

/**
 * 获取监控状态
 * @returns {Object} 监控统计
 */
function getMonitoringStats() {
  return {
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    errors: {
      total: errorStats.totalErrors,
      byType: Object.fromEntries(errorStats.errorsByType),
      byRoute: Object.fromEntries(errorStats.errorsByRoute),
      recent: errorStats.recentErrors.slice(0, 10) // 只返回最近 10 条
    }
  };
}

/**
 * 健康检查中间件
 */
function healthCheck(req, res) {
  const stats = getMonitoringStats();
  
  // 如果错误过多，返回警告状态
  const isHealthy = stats.errors.total < 100;
  
  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    message: isHealthy ? '服务运行正常' : '服务状态异常',
    status: isHealthy ? 'healthy' : 'degraded',
    ...stats
  });
}

module.exports = {
  errorMonitoring,
  performanceMonitoring,
  getMonitoringStats,
  healthCheck,
  recordError
};
