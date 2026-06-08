/**
 * 默认配置模块
 * @module manpower/defaults
 */

// 默认基地列表
const DEFAULT_BASES = ['溧阳', '宁德', '宁波', '宜宾', '欧洲'];

// 默认工种列表
const DEFAULT_JOB_TYPES = ['机装工', '电装工', '调试工', '设计工程师', '采购工程师'];

/**
 * 创建默认配置
 * @param {string} base - 基地
 * @param {string} month - 月份
 * @returns {Object}
 */
function createDefaultConfig(base, month) {
    const personnel = {
        machine_installer: 10,
        elec_installer: 8,
        debugger: 6,
        design_engineer: 5,
        purchase_engineer: 3,
    };
    return {
        base,
        month,
        personnel,
        available: Object.values(personnel).reduce((sum, v) => sum + (v || 0), 0),
        working_hours: 176,
        notes: '默认配置',
    };
}

/**
 * 获取所有基地列表
 * @returns {Array}
 */
function getBases() {
    const db = require('../../models/database');
    const configs = db.getAllManpowerConfig();
    const bases = new Set(DEFAULT_BASES);
    configs.forEach(c => bases.add(c.base));
    return Array.from(bases).sort();
}

/**
 * 获取工种列表
 * @returns {Array}
 */
function getJobTypes() {
    return DEFAULT_JOB_TYPES;
}

module.exports = {
    DEFAULT_BASES,
    DEFAULT_JOB_TYPES,
    createDefaultConfig,
    getBases,
    getJobTypes,
};
