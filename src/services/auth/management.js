/**
 * 用户管理模块
 * @module auth/management
 */

const db = require('../../models/database');
const { hashPassword, verifyPassword, generateRandomPassword } = require('./password');
const { getUserById } = require('./users');

const VALID_ROLES = ['admin', 'manager', 'engineer', 'user'];
const VALID_STATUSES = ['active', 'disabled'];

/**
 * 设置用户角色
 * @param {string} userId - 用户 ID
 * @param {string} role - 角色
 * @returns {Object}
 */
function setUserRole(userId, role) {
    if (!VALID_ROLES.includes(role)) {
        throw new Error('无效的角色');
    }

    const user = getUserById(userId);
    if (!user) {
        throw new Error('用户不存在');
    }

    return db.updateUser(userId, { role });
}

/**
 * 设置用户状态
 * @param {string} userId - 用户 ID
 * @param {string} status - 状态
 * @returns {Object}
 */
function setUserStatus(userId, status) {
    if (!VALID_STATUSES.includes(status)) {
        throw new Error('无效的状态');
    }

    const user = getUserById(userId);
    if (!user) {
        throw new Error('用户不存在');
    }

    return db.updateUser(userId, { status });
}

/**
 * 修改密码
 * @param {string} userId - 用户 ID
 * @param {Object} passwords - 密码信息
 * @returns {boolean}
 */
async function changePassword(userId, passwords) {
    const { oldPassword, newPassword } = passwords;

    if (!newPassword || newPassword.length < 6) {
        throw new Error('新密码长度不能少于6位');
    }

    const user = getUserById(userId);
    if (!user) {
        throw new Error('用户不存在');
    }

    // 验证旧密码
    const isValid = await verifyPassword(oldPassword, user.password);
    if (!isValid) {
        throw new Error('原密码错误');
    }

    db.updateUser(userId, { password: await hashPassword(newPassword) });
    return true;
}

/**
 * 重置密码
 * @param {string} userId - 用户 ID
 * @returns {string} 新密码
 */
async function resetPassword(userId) {
    const user = getUserById(userId);
    if (!user) {
        throw new Error('用户不存在');
    }

    const newPassword = generateRandomPassword();
    db.updateUser(userId, { password: await hashPassword(newPassword) });

    return newPassword;
}

module.exports = {
    setUserRole,
    setUserStatus,
    changePassword,
    resetPassword,
};
