/**
 * 人力配置管理模块
 * @module manpower/config
 */

const db = require('../../models/database');
const { createDefaultConfig } = require('./defaults');
const { validatePersonnel, validateWorkingHours } = require('./validator');
const { getBaseParent, getBaseSubBases } = require('../../utils/baseUtils');

/**
 * 获取人力配置
 * 支持子基地继承父基地配置
 * @param {Object} params - 查询参数
 * @returns {Object|null}
 */
function getManpowerConfig(params) {
    const { base, month } = params;

    if (!base || !month) {
        throw new Error('基地和月份不能为空');
    }

    // 1. 先精确匹配
    let config = db.getManpowerConfig(base, month);

    // 2. 如果没有，尝试继承父基地配置
    if (!config) {
        const parent = getBaseParent(base);
        if (parent) {
            config = db.getManpowerConfig(parent, month);
        }
    }

    if (!config) {
        return createDefaultConfig(base, month);
    }

    // 确保返回的 config 包含 available 汇总字段（兼容前端期望）
    if (!config.available && config.personnel) {
        config.available = Object.values(config.personnel).reduce((sum, v) => sum + (v || 0), 0);
    }

    return config;
}

/**
 * 获取基地（含子基地）的汇总人力配置
 * 用于选择父基地（如"惠州"）时汇总所有子基地的配置
 * @param {Object} params - 查询参数
 * @returns {Object}
 */
function getManpowerConfigAggregate(params) {
    const { base, month } = params;

    if (!base || !month) {
        throw new Error('基地和月份不能为空');
    }

    // 获取该基地下的所有子基地
    const subBases = getBaseSubBases(base);
    const totalPersonnel = {};
    let hasAnyConfig = false;

    subBases.forEach(b => {
        const cfg = db.getManpowerConfig(b, month);
        if (cfg && cfg.personnel) {
            hasAnyConfig = true;
            Object.entries(cfg.personnel).forEach(([key, val]) => {
                totalPersonnel[key] = (totalPersonnel[key] || 0) + (val || 0);
            });
        }
    });

    if (!hasAnyConfig) {
        return createDefaultConfig(base, month);
    }

    return {
        base,
        month,
        personnel: totalPersonnel,
        notes: `汇总 ${subBases.length} 个子基地配置`,
        working_hours: 176
    };
}

/**
 * 更新人力配置
 * @param {Object} data - 配置数据
 * @returns {Object}
 */
function updateManpowerConfig(data) {
    const { base, month, personnel, working_hours } = data;

    if (!base || !month) {
        throw new Error('基地和月份不能为空');
    }

    if (personnel) {
        validatePersonnel(personnel);
    }

    if (working_hours !== undefined) {
        validateWorkingHours(working_hours);
    }

    const config = {
        base,
        month,
        personnel: personnel || {},
        working_hours: working_hours || 176,
        updated_by: data.updated_by,
        notes: data.notes || '',
    };

    return db.upsertManpowerConfig(config);
}

module.exports = {
    getManpowerConfig,
    getManpowerConfigAggregate,
    updateManpowerConfig,
};
