/**
 * Excel 工具模块 - 处理 Excel 日期转换、Sheet识别和字段映射
 */
const xlsx = require('xlsx');

// 配置表检测关键词
const CONFIG_KEYWORDS = ['部门', '岗位', '机型', '阶段', '人数'];

// 交付计划表检测关键词
const DELIVERY_KEYWORDS = ['区域/拉线', '工序名称', '合同号', '机装开始时间', '区域', '拉线'];

// 字段映射配置（中文表头 -> 数据库字段）
const FIELD_MAPPING = {
    // 基础字段
    '区域/拉线': 'region',
    '区域拉线': 'region',  // 兼容无斜杠格式
    '区域': 'region',
    '拉线': 'region',
    '工序名称': 'process_name',
    '合同号': 'contract_no',
    '机装开始时间': 'machine_install_start',
    '机装完成时间': 'machine_install_end',
    '电装开始时间': 'elec_install_start',
    '电装完成时间': 'elec_install_end',
    '调试完成时间': 'debug_end',
    '计划发货时间': 'ship_plan_date',
    '装配基地': 'base',
    '基地': 'base',
    // 扩展字段（兼容原有数据）
    '序号': 'seq_no',
    '客户': 'customer',
    '批次': 'batch',
    '效率': 'efficiency',
    '效率（PPM）': 'efficiency',  // 兼容带单位的格式
    '数量': 'quantity',
    'PO日期': 'po_date',  // 兼容PO日期
    '下单日期': 'po_date',
    '当前阶段': 'current_stage',
    '目前阶段': 'current_stage',  // 兼容"目前阶段"
    '状态': 'status',
    '目前状态': 'status',  // 兼容"目前状态"
    '业务员': 'salesperson',
    '客户需求时间': 'customer_required_date',
    '客户需求日期': 'customer_required_date',
    '设计开始时间': 'design_start',
    '设计完成时间': 'design_end',
    '采购完成时间': 'purchase_end',
    '发料开始时间': 'material_issue_start',
    '发料完成时间': 'material_issue_end',
    '装配完成时间': 'assembly_end',
    'FAT开始时间': 'fat_start',
    'FAT完成时间': 'fat_end',
    '打包完成时间': 'pack_end',
    '发货就绪日期': 'ship_ready_date',
    'PMO': 'pmo',
    '项目名称': 'project_name',
    // 其他可能的时间字段
    '机械长交期下单': 'mechanical_po_date',
    '电子长交期下单': 'elec_po_date'
};

/**
 * Excel 日期转换为 JS Date
 * @param {*} excelDate - Excel 日期值（可能是数字、字符串或 Date 对象）
 * @returns {string|null} - ISO 日期字符串 (YYYY-MM-DD) 或 null
 */
function excelDateToJSDate(excelDate) {
    if (!excelDate) return null;
    
    // 如果已经是 Date 对象
    if (excelDate instanceof Date) {
        if (isNaN(excelDate.getTime())) return null;
        return excelDate.toISOString().split('T')[0];
    }
    
    // 如果是字符串，尝试解析
    if (typeof excelDate === 'string') {
        // 尝试直接解析日期字符串
        const parsed = new Date(excelDate);
        if (!isNaN(parsed.getTime())) {
            return parsed.toISOString().split('T')[0];
        }
        // 处理 '2026.03.15' 格式
        const dotFormat = excelDate.replace(/\./g, '-');
        const parsed2 = new Date(dotFormat);
        if (!isNaN(parsed2.getTime())) {
            return parsed2.toISOString().split('T')[0];
        }
        return null;
    }
    
    // 如果是数字（Excel日期格式）
    if (typeof excelDate === 'number') {
        // Excel日期是从1900年1月1日开始计算的天数
        // Excel 的日期系统有 1900 年闰年 bug，需要修正
        const excelEpoch = new Date(1899, 11, 30);
        const jsDate = new Date(excelEpoch.getTime() + excelDate * 24 * 60 * 60 * 1000);
        if (isNaN(jsDate.getTime())) return null;
        return jsDate.toISOString().split('T')[0];
    }
    
    return null;
}

/**
 * 读取 Excel 文件
 * @param {string} filePath - 文件路径
 * @returns {Object} - 工作簿对象
 */
function readExcel(filePath) {
    return xlsx.readFile(filePath, { cellDates: true });
}

/**
 * 将工作表转换为 JSON
 * @param {Object} sheet - 工作表对象
 * @param {Object} options - 选项
 * @returns {Array} - JSON 数组
 */
function sheetToJson(sheet, options = {}) {
    return xlsx.utils.sheet_to_json(sheet, options);
}

/**
 * 检测Sheet类型
 * @param {Object} sheet - 工作表对象
 * @returns {string} - 'config' | 'delivery' | 'unknown'
 */
function detectSheetType(sheet) {
    // 读取表头行（前5行，用于复合表头检测）
    const data = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    
    if (!data || data.length === 0) {
        return 'unknown';
    }
    
    // 尝试单行道和复合表头检测
    let configMaxMatch = 0;
    let deliveryMaxMatch = 0;
    
    // 扫描前5行，考虑单行道和复合表头
    for (let i = 0; i < Math.min(5, data.length); i++) {
        const row = data[i];
        if (!Array.isArray(row)) continue;
        
        // 单行道检测
        const rowText = row.map(cell => String(cell || '').trim()).join(',');
        const configMatch = CONFIG_KEYWORDS.filter(kw => rowText.includes(kw)).length;
        const deliveryMatch = DELIVERY_KEYWORDS.filter(kw => rowText.includes(kw)).length;
        
        configMaxMatch = Math.max(configMaxMatch, configMatch);
        deliveryMaxMatch = Math.max(deliveryMaxMatch, deliveryMatch);
        
        // 复合表头检测（与下一行合并）
        if (i < data.length - 1) {
            const nextRow = data[i + 1];
            if (Array.isArray(nextRow)) {
                const compositeText = rowText + ',' + nextRow.map(cell => String(cell || '').trim()).join(',');
                const compositeConfigMatch = CONFIG_KEYWORDS.filter(kw => compositeText.includes(kw)).length;
                const compositeDeliveryMatch = DELIVERY_KEYWORDS.filter(kw => compositeText.includes(kw)).length;
                
                configMaxMatch = Math.max(configMaxMatch, compositeConfigMatch);
                deliveryMaxMatch = Math.max(deliveryMaxMatch, compositeDeliveryMatch);
            }
        }
    }
    
    // 判断类型（优先识别为交付计划表）
    if (deliveryMaxMatch >= 2) {
        return 'delivery';
    } else if (configMaxMatch >= 2) {
        return 'config';
    }
    
    return 'unknown';
}

/**
 * 解析表头映射（支持复合表头和模糊匹配）
 * @param {Array} headers - 表头数组
 * @returns {Object} - { 列索引: 数据库字段名 }
 */
function parseHeaderMapping(headers) {
    const mapping = {};
    
    headers.forEach((header, index) => {
        const headerStr = String(header || '').trim();
        
        // 1. 直接匹配
        if (FIELD_MAPPING[headerStr]) {
            mapping[index] = FIELD_MAPPING[headerStr];
            return;
        }
        
        // 2. 复合表头匹配（如 "区域信息-基地"，尝试匹配 "基地"）
        if (headerStr.includes('-')) {
            const parts = headerStr.split('-').map(s => s.trim());
            for (const part of parts) {
                if (FIELD_MAPPING[part]) {
                    mapping[index] = FIELD_MAPPING[part];
                    return;
                }
            }
        }
        
        // 3. 模糊匹配（表头包含关键词）
        for (const [key, value] of Object.entries(FIELD_MAPPING)) {
            // 如果表头包含关键词，或关键词包含表头
            if (headerStr.includes(key) || key.includes(headerStr)) {
                // 只有当表头长度足够（避免太短的关键词误匹配）
                if (headerStr.length >= 2 && key.length >= 2) {
                    mapping[index] = value;
                    return;
                }
            }
        }
    });
    
    return mapping;
}

/**
 * 解析交付计划数据
 * @param {Object} sheet - 工作表对象
 * @returns {Object} - { headers: [], projects: [], totalRows: number, headerRowIndex: number, isComposite: boolean }
 */
function parseDeliverySheet(sheet) {
    const data = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    
    if (!data || data.length < 2) {
        return { headers: [], projects: [], totalRows: 0, headerRowIndex: 0, isComposite: false };
    }
    
    // 使用智能表头识别（支持第二行表头和复合表头）
    const { headerRowIndex, isComposite, headers } = findBestHeaderRow(data, DELIVERY_KEYWORDS);
    
    if (!headers || headers.length === 0) {
        return { headers: [], projects: [], totalRows: 0, headerRowIndex: 0, isComposite: false };
    }
    
    const columnMapping = parseHeaderMapping(headers);
    
    const projects = [];
    const requiredFields = ['region', 'contract_no'];
    
    // 数据从表头行（或复合表头的第二行）之后开始
    const dataStartRow = isComposite ? headerRowIndex + 2 : headerRowIndex + 1;
    
    for (let i = dataStartRow; i < data.length; i++) {
        const row = data[i];
        if (!Array.isArray(row) || row.length === 0) continue;
        
        const project = {};
        let hasRequired = false;
        
        Object.entries(columnMapping).forEach(([colIndex, fieldName]) => {
            const value = row[colIndex];
            
            // 日期字段转换
            if (fieldName.includes('_date') || fieldName.includes('_start') || fieldName.includes('_end')) {
                project[fieldName] = excelDateToJSDate(value);
            } else {
                project[fieldName] = value !== undefined ? value : null;
            }
            
            // 检查必需字段
            if (requiredFields.includes(fieldName) && value) {
                hasRequired = true;
            }
        });
        
        // 只添加有必需字段的数据行
        if (hasRequired) {
            // 设置默认值
            project.quantity = project.quantity || 1;
            projects.push(project);
        }
    }
    
    return {
        headers,
        columnMapping,
        projects,
        totalRows: data.length - dataStartRow,
        headerRowIndex,
        isComposite
    };
}

/**
 * 查找最佳表头行
 * @param {Array} data - 工作表数据
 * @param {Array} keywords - 检测关键词
 * @param {number} maxRows - 最大扫描行数
 * @returns {Object} - { headerRowIndex: number, isComposite: boolean, headers: [] }
 */
function findBestHeaderRow(data, keywords, maxRows = 5) {
    if (!data || data.length === 0) {
        return { headerRowIndex: 0, isComposite: false, headers: [] };
    }
    
    let bestMatch = { index: 0, score: 0, isComposite: false };
    
    // 扫描前几行，找出匹配度最高的表头行
    for (let i = 0; i < Math.min(maxRows, data.length); i++) {
        const row = data[i];
        if (!Array.isArray(row)) continue;
        
        const rowText = row.map(cell => String(cell || '').trim()).join(',');
        const matchCount = keywords.filter(kw => rowText.includes(kw)).length;
        
        // 单行道匹配
        if (matchCount > bestMatch.score) {
            bestMatch = { index: i, score: matchCount, isComposite: false };
        }
        
        // 尝试复合表头（当前行 + 下一行）
        if (i < data.length - 1) {
            const nextRow = data[i + 1];
            if (Array.isArray(nextRow)) {
                const compositeText = rowText + ',' + nextRow.map(cell => String(cell || '').trim()).join(',');
                const compositeMatchCount = keywords.filter(kw => compositeText.includes(kw)).length;
                
                if (compositeMatchCount > bestMatch.score) {
                    bestMatch = { index: i, score: compositeMatchCount, isComposite: true };
                }
            }
        }
    }
    
    // 生成最终表头
    let headers;
    if (bestMatch.isComposite && bestMatch.index < data.length - 1) {
        // 复合表头：合并两行
        const row1 = data[bestMatch.index];
        const row2 = data[bestMatch.index + 1];
        headers = row1.map((cell, idx) => {
            const cell1 = String(cell || '').trim();
            const cell2 = String(row2[idx] || '').trim();
            // 如果第一行是总标题，第二行是具体字段，优先用第二行
            // 如果两行都有内容，用"第一行-第二行"组合
            if (cell1 && cell2 && !keywords.includes(cell1) && keywords.includes(cell2)) {
                return cell2; // 第一行是分类，第二行是字段名
            } else if (cell1 && cell2) {
                return `${cell1}-${cell2}`; // 组合表头
            } else {
                return cell1 || cell2;
            }
        });
    } else {
        headers = data[bestMatch.index];
    }
    
    return {
        headerRowIndex: bestMatch.index,
        isComposite: bestMatch.isComposite,
        headers: headers || []
    };
}

/**
 * 解析人力标准配置表
 * @param {Object} sheet - 工作表对象
 * @returns {Object} - { headers: [], configs: [], headerRowIndex: number, isComposite: boolean }
 */
function parseConfigSheet(sheet) {
    const data = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    
    if (!data || data.length < 2) {
        return { headers: [], configs: [], headerRowIndex: 0, isComposite: false };
    }
    
    // 使用智能表头识别
    const { headerRowIndex, isComposite, headers } = findBestHeaderRow(data, CONFIG_KEYWORDS);
    
    if (!headers || headers.length === 0) {
        return { headers: [], configs: [], headerRowIndex: 0, isComposite: false };
    }
    
    const configs = [];
    // 数据从表头行（或复合表头的第二行）之后开始
    const dataStartRow = isComposite ? headerRowIndex + 2 : headerRowIndex + 1;
    
    for (let i = dataStartRow; i < data.length; i++) {
        const row = data[i];
        if (!Array.isArray(row) || !row[0]) continue;
        
        const config = {};
        headers.forEach((header, index) => {
            config[String(header)] = row[index];
        });
        
        configs.push(config);
    }
    
    return { headers, configs, headerRowIndex, isComposite };
}

/**
 * 分析工作簿中的所有Sheet
 * @param {string} filePath - 文件路径
 * @returns {Object} - 分析结果
 */
function analyzeWorkbook(filePath) {
    const workbook = readExcel(filePath);
    const result = {
        sheetNames: workbook.SheetNames,
        detectedSheets: {
            config: null,      // 人力标准配置
            delivery: null     // 交付计划
        },
        sheetTypes: {},
        parseResults: {}
    };
    
    workbook.SheetNames.forEach(sheetName => {
        const sheet = workbook.Sheets[sheetName];
        const type = detectSheetType(sheet);
        
        result.sheetTypes[sheetName] = type;
        
        if (type === 'config' && !result.detectedSheets.config) {
            result.detectedSheets.config = sheetName;
            result.parseResults.config = parseConfigSheet(sheet);
        } else if (type === 'delivery' && !result.detectedSheets.delivery) {
            result.detectedSheets.delivery = sheetName;
            result.parseResults.delivery = parseDeliverySheet(sheet);
        }
    });
    
    return result;
}

/**
 * 验证解析结果
 * @param {Object} analysis - 分析结果
 * @returns {Object} - { valid: boolean, errors: [], warnings: [] }
 */
function validateAnalysis(analysis) {
    const errors = [];
    const warnings = [];
    
    // 必需：交付计划表
    if (!analysis.detectedSheets.delivery) {
        errors.push('未检测到交付计划表，请确保表格包含"区域/拉线"、"合同号"等字段');
    } else {
        const deliveryResult = analysis.parseResults.delivery;
        if (!deliveryResult.projects || deliveryResult.projects.length === 0) {
            errors.push('交付计划表中未找到有效数据');
        } else {
            // 检查必需字段
            const firstProject = deliveryResult.projects[0];
            const requiredFields = ['region', 'contract_no'];
            const missingFields = requiredFields.filter(f => !firstProject[f]);
            if (missingFields.length > 0) {
                warnings.push(`以下字段可能未映射: ${missingFields.join(', ')}`);
            }
        }
    }
    
    // 可选：人力配置表
    if (!analysis.detectedSheets.config) {
        warnings.push('未检测到人力标准配置表（可选）');
    }
    
    return {
        valid: errors.length === 0,
        errors,
        warnings
    };
}

module.exports = {
    excelDateToJSDate,
    readExcel,
    sheetToJson,
    detectSheetType,
    parseHeaderMapping,
    parseDeliverySheet,
    parseConfigSheet,
    analyzeWorkbook,
    validateAnalysis,
    FIELD_MAPPING
};
