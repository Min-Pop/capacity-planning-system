/**
 * 核心认证逻辑
 * @module auth/core
 */

const db = require('../../models/database');
const { generateToken, verifyToken } = require('./token');
const { verifyPassword } = require('./password');
const { getUserByUsername } = require('./users');

// Token 过期时间显示
const TOKEN_EXPIRES = '24h';

/**
 * 用户登录
 * @param {Object} credentials - 登录凭证
 * @param {string} credentials.username - 用户名
 * @param {string} credentials.password - 密码
 * @returns {Promise<Object>} 登录结果
 */
async function login(credentials) {
    const { username, password } = credentials;

    if (!username || !password) {
        const err = new Error('用户名和密码不能为空');
        err.status = 400;
        throw err;
    }

    const user = await getUserByUsername(username);
    if (!user) {
        const err = new Error('用户不存在');
        err.status = 401;
        throw err;
    }

    // 验证密码
    const isValid = await verifyPassword(password, user.password);
    if (!isValid) {
        const err = new Error('密码错误');
        err.status = 401;
        throw err;
    }

    // 检查用户状态
    if (user.status === 'disabled') {
        const err = new Error('用户已被禁用');
        err.status = 403;
        throw err;
    }

    // 生成 Token
    const token = generateToken(user);

    // 更新最后登录时间
    db.updateUser(user.id, { last_login: new Date().toISOString() });

    return {
        success: true,
        token,
        expiresIn: TOKEN_EXPIRES,
        user: {
            id: user.id,
            username: user.username,
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department,
        },
    };
}

module.exports = {
    login,
    verifyToken,
};
