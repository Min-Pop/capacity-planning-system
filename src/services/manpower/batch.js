/**
 * 批量操作模块
 * @module manpower/batch
 */

const { updateManpowerConfig } = require('./config');

/**
 * 批量更新人力配置
 * @param {Array} configs - 配置数组
 * @returns {Array}
 */
function batchUpdateManpowerConfig(configs) {
    if (!Array.isArray(configs)) {
        throw new Error('配置数据必须是数组');
    }

    const results = [];

    for (const config of configs) {
        try {
            const result = updateManpowerConfig(config);
            results.push({ success: true, data: result });
        } catch (error) {
            results.push({ success: false, error: error.message, data: config });
        }
    }

    return results;
}

module.exports = {
    batchUpdateManpowerConfig,
};
