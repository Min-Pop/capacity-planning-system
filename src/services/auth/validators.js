/**
 * 验证模块
 * @module auth/validators
 */

/**
 * 验证邮箱格式
 * @param {string} email - 邮箱地址
 * @returns {boolean}
 */
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * 清洗用户数据
 * @param {Object} data - 原始数据
 * @returns {Object}
 */
function cleanUserData(data) {
    const cleaned = {};

    if (data.username || data.user_name) {
        cleaned.username = String(data.username || data.user_name).trim();
    }

    if (data.name) {
        cleaned.name = String(data.name).trim();
    }

    if (data.email) {
        cleaned.email = String(data.email).trim().toLowerCase();
    }

    if (data.phone) {
        cleaned.phone = String(data.phone).trim();
    }

    if (data.role) {
        cleaned.role = String(data.role).trim().toLowerCase();
    }

    if (data.department || data.dept) {
        cleaned.department = String(data.department || data.dept).trim();
    }

    if (data.employee_id || data.employeeId || data.工号) {
        cleaned.employeeId = String(data.employee_id || data.employeeId || data.工号).trim();
    }

    return cleaned;
}

/**
 * 验证用户数据
 * @param {Object} data - 用户数据
 * @returns {Object}
 */
function validateUserData(data) {
    const errors = [];

    if (!data.username) {
        errors.push('用户名不能为空');
    } else if (data.username.length < 3) {
        errors.push('用户名长度不能少于3位');
    }

    if (!data.name) {
        errors.push('姓名不能为空');
    }

    if (data.email && !isValidEmail(data.email)) {
        errors.push('邮箱格式不正确');
    }

    if (data.role) {
        const validRoles = ['admin', 'manager', 'engineer', 'user'];
        if (!validRoles.includes(data.role)) {
            errors.push('无效的角色');
        }
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}

module.exports = {
    isValidEmail,
    cleanUserData,
    validateUserData,
};
