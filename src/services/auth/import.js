/**
 * 用户导入模块
 * @module auth/import
 */

const db = require('../../models/database');
const { parseUserExcel } = require('../../utils/excelParser');
const { hashPassword } = require('./password');
const { cleanUserData, validateUserData } = require('./validators');
const { getUserByUsername } = require('./users');

/**
 * 批量导入用户
 * @param {Buffer} fileBuffer - Excel 文件 Buffer
 * @returns {Promise<Object>} 导入结果
 */
async function importUsers(fileBuffer) {
    const users = parseUserExcel(fileBuffer);

    if (!users || users.length === 0) {
        throw new Error('Excel文件中没有有效的用户数据');
    }

    const validUsers = [];
    const invalidUsers = [];

    for (let i = 0; i < users.length; i++) {
        const user = users[i];
        const index = i;
        const cleaned = cleanUserData(user);
        const validation = validateUserData(cleaned);

        if (validation.valid) {
            // 检查用户名是否已存在
            const existing = getUserByUsername(cleaned.username);
            if (existing) {
                invalidUsers.push({
                    row: index + 2,
                    data: user,
                    errors: ['用户名已存在'],
                });
            } else {
                // 设置默认密码
                cleaned.password = await hashPassword('123456');
                cleaned.status = 'active';
                cleaned.role = cleaned.role || 'user';
                validUsers.push(cleaned);
            }
        } else {
            invalidUsers.push({
                row: index + 2,
                data: user,
                errors: validation.errors,
            });
        }
    }

    // 批量创建用户
    let createdUsers = [];
    if (validUsers.length > 0) {
        createdUsers = db.batchCreateUsers(validUsers);
    }

    return {
        success: true,
        total: users.length,
        created: createdUsers.length,
        failed: invalidUsers.length,
        invalidUsers: invalidUsers.slice(0, 10),
    };
}

module.exports = {
    importUsers,
};
