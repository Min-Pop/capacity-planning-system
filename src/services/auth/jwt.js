const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = '24h';

// 延迟检查 JWT_SECRET，允许在 require 时未设置
function checkSecret() {
    if (!JWT_SECRET) {
        throw new Error('JWT_SECRET 环境变量未设置');
    }
}

/**
 * 生成 JWT Token
 * @param {Object} payload - 载荷数据
 * @returns {string} JWT Token
 */
function generateToken(payload) {
    checkSecret();
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * 验证 JWT Token
 * @param {string} token - JWT Token
 * @returns {Object} 解码后的数据
 */
function verifyToken(token) {
    checkSecret();
    return jwt.verify(token, JWT_SECRET);
}

module.exports = {
    generateToken,
    verifyToken,
    JWT_SECRET,
    JWT_EXPIRES_IN
};
