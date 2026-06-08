const { verifyToken: verifyJwtToken } = require('../services/auth/jwt');
const { verifyToken: verifyLegacyToken } = require('../services/auth/token');
const { getUserById } = require('../services/auth/users');
const { asyncHandler } = require('./error');

function decodeAuthToken(token) {
    try {
        return verifyJwtToken(token);
    } catch (jwtError) {
        const legacyResult = verifyLegacyToken(token);

        if (!legacyResult || !legacyResult.valid || !legacyResult.userId) {
            throw jwtError;
        }

        const user = getUserById(legacyResult.userId);
        if (!user) {
            throw jwtError;
        }

        return {
            id: user.id,
            username: user.username,
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department,
            status: user.status
        };
    }
}

/**
 * JWT 认证中间件
 */
function authMiddleware(req, res, next) {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: '未提供认证令牌'
            });
        }
        
        const token = authHeader.substring(7);
        const decoded = decodeAuthToken(token);
        
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: '认证令牌无效或已过期'
        });
    }
}

/**
 * 可选认证中间件 (不强制要求登录)
 */
function optionalAuth(req, res, next) {
    try {
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.substring(7);
            req.user = decodeAuthToken(token);
        }
        next();
    } catch (error) {
        next();
    }
}

/**
 * 管理员权限中间件
 */
function managerMiddleware(req, res, next) {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: '未提供认证令牌'
            });
        }
        
        const token = authHeader.substring(7);
        const decoded = decodeAuthToken(token);
        
        // 检查是否为管理员角色
        if (decoded.role !== 'admin' && decoded.role !== 'manager') {
            return res.status(403).json({
                success: false,
                message: '权限不足，需要管理员权限'
            });
        }
        
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: '认证令牌无效或已过期'
        });
    }
}

/**
 * 特定角色权限检查
 */
function requireRole(roles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: '未登录'
            });
        }
        
        const roleArray = Array.isArray(roles) ? roles : [roles];
        if (!roleArray.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: '权限不足'
            });
        }
        
        next();
    };
}

module.exports = {
    authMiddleware,
    authenticate: authMiddleware,  // 别名，兼容测试
    optionalAuth,
    managerMiddleware,
    requireRole,
    asyncHandler  // 导出 asyncHandler
};
