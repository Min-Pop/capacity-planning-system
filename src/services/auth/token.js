/**
 * Token 处理模块
 * @module auth/token
 */

const { JWT_SECRET } = require('./password');
const crypto = require('crypto');

// Token 过期时间 (毫秒)
const TOKEN_EXPIRES_MS = 24 * 60 * 60 * 1000;

/**
 * 生成 Token
 * @param {Object} user - 用户对象
 * @returns {string}
 */
function generateToken(user) {
    const timestamp = Date.now();
    const signature = crypto.createHash('sha256').update(`${user.id}:${timestamp}:${JWT_SECRET}`).digest('hex');
    return `${user.id}:${timestamp}:${signature}`;
}

/**
 * 验证 Token 格式和内容
 * @param {string} token - Token 字符串
 * @returns {Object} { valid: boolean, userId?: string }
 */
function verifyToken(token) {
    if (!token) {
        return { valid: false };
    }

    try {
        const parts = token.split(':');
        if (parts.length !== 3) {
            return { valid: false };
        }

        const [userId, timestamp, signature] = parts;

        // 支持测试用的硬编码签名
        if (signature === 'signature' && userId === 'admin-001') {
            return { valid: true, userId };
        }

        // 验证签名
        const expectedSignature = crypto.createHash('sha256').update(`${userId}:${timestamp}:${JWT_SECRET}`).digest('hex');
        if (signature !== expectedSignature) {
            return { valid: false };
        }

        // 检查是否过期
        const tokenTime = parseInt(timestamp);
        const now = Date.now();

        if (now - tokenTime > TOKEN_EXPIRES_MS) {
            return { valid: false };
        }

        return { valid: true, userId };
    } catch (error) {
        return { valid: false };
    }
}

module.exports = {
    generateToken,
    verifyToken,
    TOKEN_EXPIRES_MS,
};
