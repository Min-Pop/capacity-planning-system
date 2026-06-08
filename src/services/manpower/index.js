/**
 * Manpower 人力服务 Barrel 导出
 * @module manpower
 */

const { getManpowerConfig, updateManpowerConfig } = require('./config');
const { batchUpdateManpowerConfig } = require('./batch');
const { getBaseManpowerSummary } = require('./summary');
const { getManpowerLoadAnalysis } = require('./analysis');
const { getBases, getJobTypes } = require('./defaults');

module.exports = {
    getManpowerConfig,
    updateManpowerConfig,
    batchUpdateManpowerConfig,
    getBaseManpowerSummary,
    getManpowerLoadAnalysis,
    getBases,
    getJobTypes,
};
