/**
 * 数据清洗模块
 * @module import/cleaner
 */

const { normalizeDate } = require('../../utils/dateUtils');

/**
 * 清洗项目数据
 * @param {Object} data - 原始数据
 * @returns {Object} 清洗后的数据
 */
function cleanProjectData(data) {
    const cleaned = {};

    // 字符串字段清洗
    const stringFields = ['contract_no', 'customer', 'region', 'process_name', 'machine_type', 'base'];
    stringFields.forEach(field => {
        if (data[field]) {
            cleaned[field] = String(data[field]).trim();
        }
    });

    // 日期字段清洗
    const dateFields = ['po_date', 'design_end', 'purchase_end', 'machine_install_start',
        'machine_install_end', 'elec_install_start', 'elec_install_end',
        'debug_start', 'debug_end', 'ship_plan_date'];
    dateFields.forEach(field => {
        if (data[field]) {
            const normalized = normalizeDate(data[field]);
            if (normalized) {
                cleaned[field] = normalized;
            }
        }
    });

    return cleaned;
}

module.exports = {
    cleanProjectData,
};
