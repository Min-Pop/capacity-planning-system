/**
 * Auth 服务 Barrel 导出
 * @module auth
 */

const { login, verifyToken } = require('./core');
const { hashPassword } = require('./password');
const { getUserById, getUsers } = require('./users');
const { importUsers } = require('./import');
const { changePassword, resetPassword, setUserRole, setUserStatus } = require('./management');

module.exports = {
    // 核心认证
    login,
    verifyToken,

    // 密码处理
    hashPassword,

    // 用户查询
    getUserById,
    getUsers,

    // 导入
    importUsers,

    // 管理功能
    changePassword,
    resetPassword,
    setUserRole,
    setUserStatus,
};
