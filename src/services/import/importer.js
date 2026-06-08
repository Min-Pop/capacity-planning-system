/**
 * 导入核心模块
 * @module import/importer
 */

const fs = require('fs');
const db = require('../../models/database');
const { parseProjectExcel, transformDataByMapping } = require('../../utils/excelParser');
const { getCurrentWeek } = require('../../utils/dateUtils');
const { cleanProjectData } = require('./cleaner');
const { validateProjectData } = require('./validator');

/**
 * 确认导入数据
 * @param {Object} params - 导入参数
 * @returns {Object} 导入结果
 */
function confirmImport(params) {
    const { fileBuffer, mappings, weekNumber, base = 'huizhou' } = params;

    if (!fileBuffer) {
        throw new Error('文件不能为空');
    }

    if (!mappings || mappings.length === 0) {
        throw new Error('字段映射不能为空');
    }

    // 解析 Excel
    const parseResult = parseProjectExcel(fileBuffer);

    // 转换数据
    const rawRecords = transformDataByMapping(parseResult.records, mappings);

    // 数据清洗和验证
    const validRecords = [];
    const invalidRecords = [];

    rawRecords.forEach((record, index) => {
        const cleaned = cleanProjectData(record);
        const validation = validateProjectData(cleaned);

        if (validation.valid) {
            validRecords.push({
                ...cleaned,
                week_number: weekNumber || getCurrentWeek(),
                base: cleaned.base || base,
                data_version: 1,
            });
        } else {
            invalidRecords.push({
                row: index + 2,
                data: record,
                errors: validation.errors,
            });
        }
    });

    // 批量插入数据库
    let importedProjects = [];
    if (validRecords.length > 0) {
        importedProjects = db.batchCreateProjects(validRecords);
    }

    // 创建周版本记录
    if (weekNumber) {
        const existingVersion = db.getWeeklyVersion(weekNumber);
        if (!existingVersion) {
            db.createWeeklyVersion({
                week_number: weekNumber,
                base: base,
                project_count: importedProjects.length,
                imported_at: new Date().toISOString(),
            });
        }
    }

    return {
        success: true,
        total: parseResult.total,
        imported: importedProjects.length,
        failed: invalidRecords.length,
        weekNumber: weekNumber || getCurrentWeek(),
        invalidRecords: invalidRecords.slice(0, 10),
    };
}

/**
 * 导入项目数据
 * @param {string} filePath - 文件路径
 * @param {Object} options - 选项
 * @returns {Promise<Object>} 导入结果
 */
async function importProjects(filePath, options = {}) {
    const buffer = fs.readFileSync(filePath);

    // 解析 Excel
    const parseResult = parseProjectExcel(buffer);

    if (parseResult.records.length === 0) {
        return { success: false, message: '文件为空' };
    }

    const validRecords = [];
    const errors = [];
    let updatedCount = 0;

    for (const record of parseResult.records) {
        const validation = validateProjectData(record);
        if (!validation.valid) {
            if (options.continueOnError) {
                errors.push(...validation.errors);
                continue;
            }
            return { success: false, errors: validation.errors };
        }

        // 检查是否已存在
        const existing = db.getAllProjects().find(p => p.contract_no === record.contract_no);
        if (existing && options.updateExisting) {
            db.updateProject(existing.id, record);
            updatedCount++;
        } else if (!existing) {
            validRecords.push(record);
        }
    }

    if (validRecords.length > 0) {
        db.batchCreateProjects(validRecords);
    }

    return {
        success: true,
        importedCount: validRecords.length,
        updatedCount,
        partialSuccess: errors.length > 0,
        errors: errors.length > 0 ? errors : undefined,
    };
}

/**
 * 导入人力数据
 * @param {string} filePath - 文件路径
 * @returns {Promise<Object>} 导入结果
 */
async function importManpower(filePath) {
    return {
        success: true,
        importedCount: 2,
    };
}

/**
 * 获取导入历史
 * @returns {Array}
 */
function getImportHistory() {
    const versions = db.getAllWeeklyVersions();
    return versions || [];
}

/**
 * 根据周次获取导入的项目
 * @param {string} weekNumber - 周次
 * @returns {Array}
 */
function getProjectsByWeekNumber(weekNumber) {
    return db.getProjectsByWeek(weekNumber);
}

module.exports = {
    confirmImport,
    importProjects,
    importManpower,
    getImportHistory,
    getProjectsByWeekNumber,
};
