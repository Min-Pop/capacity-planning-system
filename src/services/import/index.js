/**
 * Import 导入服务 Barrel 导出
 * @module import
 */

const { analyzeExcel } = require('./analyzer');
const { confirmImport, importProjects, importManpower, getImportHistory, getProjectsByWeekNumber } = require('./importer');
const { cleanProjectData } = require('./cleaner');
const { validateProjectData, validateDates, validateCapacity } = require('./validator');
const { generateProjectTemplate, logImportHistory } = require('./template');

module.exports = {
    // 分析
    analyzeExcel,

    // 导入
    confirmImport,
    importProjects,
    importManpower,

    // 查询
    getImportHistory,
    getProjectsByWeekNumber,

    // 清洗
    cleanProjectData,

    // 验证
    validateProjectData,
    validateDates,
    validateCapacity,

    // 模板
    generateProjectTemplate,
    logImportHistory,
};
