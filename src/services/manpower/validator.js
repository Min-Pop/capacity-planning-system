/**
 * 人力配置验证模块
 * @module manpower/validator
 */

/**
 * 验证人员配置
 * @param {Object} personnel - 人员配置
 */
function validatePersonnel(personnel) {
    for (const [job, count] of Object.entries(personnel)) {
        const num = parseInt(count);
        if (isNaN(num) || num < 0 || num > 1000) {
            throw new Error(`${job} 人数设置不合理`);
        }
    }
}

/**
 * 验证工时
 * @param {number} workingHours - 工时
 */
function validateWorkingHours(workingHours) {
    if (workingHours < 0 || workingHours > 744) {
        throw new Error('月工时设置不合理');
    }
}

module.exports = {
    validatePersonnel,
    validateWorkingHours,
};
