/**
 * 用户查询模块
 * @module auth/users
 */

const db = require('../../models/database');

/**
 * 根据 ID 获取用户
 * @param {string} userId - 用户 ID
 * @returns {Object|null}
 */
function getUserById(userId) {
    return db.getUserById(userId);
}

/**
 * 根据用户名获取用户
 * @param {string} username - 用户名
 * @returns {Object|null}
 */
function getUserByUsername(username) {
    return db.getUserByUsername(username);
}

/**
 * 获取用户列表
 * @param {Object} params - 查询参数
 * @returns {Array}
 */
function getUsers(params = {}) {
    let users = db.getAllUsers();

    // 过滤条件
    if (params.role) {
        users = users.filter(u => u.role === params.role);
    }

    if (params.department) {
        users = users.filter(u => u.department === params.department);
    }

    if (params.status) {
        users = users.filter(u => u.status === params.status);
    }

    // 关键词搜索
    if (params.keyword) {
        const keyword = params.keyword.toLowerCase();
        users = users.filter(u =>
            (u.username && u.username.toLowerCase().includes(keyword)) ||
            (u.name && u.name.toLowerCase().includes(keyword)) ||
            (u.email && u.email.toLowerCase().includes(keyword))
        );
    }

    // 排除密码字段
    return users.map(u => ({
        id: u.id,
        username: u.username,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        department: u.department,
        employeeId: u.employeeId,
        status: u.status,
        created_at: u.created_at,
        last_login: u.last_login,
    }));
}

module.exports = {
    getUserById,
    getUserByUsername,
    getUsers,
};
