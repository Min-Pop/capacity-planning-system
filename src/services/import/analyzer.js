/**
 * Excel 分析模块
 * @module import/analyzer
 */

const { parseProjectExcel, analyzeFieldMapping } = require('../../utils/excelParser');

/**
 * 分析 Excel 文件，返回字段映射建议
 * @param {Buffer} buffer - 文件 Buffer
 * @returns {Object} 分析结果
 */
function analyzeExcel(buffer) {
    const parseResult = parseProjectExcel(buffer);

    if (!parseResult.headers || parseResult.headers.length === 0) {
        throw new Error('无法识别Excel表头');
    }

    const mappings = analyzeFieldMapping(parseResult.headers);

    return {
        totalRows: parseResult.total,
        headers: parseResult.headers,
        mappings: mappings,
        sampleData: parseResult.records.slice(0, 3),
        autoConfirmCount: mappings.filter(m => m.isConfirmed).length,
    };
}

module.exports = {
    analyzeExcel,
};
