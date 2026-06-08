/**
 * Excel 工具模块 - 针对实际交付计划文件的优化版本
 * 处理 "每周二：更新各项目内（外）交付计划.xlsx" 格式
 */
const xlsx = require('xlsx');

// 实际文件字段映射（中文表头 -> 数据库字段）
const FIELD_MAPPING = {
    // 基础字段
    '序号': 'seq_no',
    '客户': 'customer',
    '区域/拉线': 'line',
    '区域拉线': 'line',
    '区域': 'region',
    '拉线': 'line',
    '客户+区域': 'region',
    '批次': 'batch',
    '效率\n（PPM）': 'efficiency',
    '效率（PPM）': 'efficiency',
    '工序名称': 'process_name',
    '合同名称': 'contract_no',  // 注意：实际文件用"合同名称"
    '合同号': 'contract_no',
    '数量': 'quantity',
    'PO\n日期': 'po_date',
    'PO日期': 'po_date',
    '下单日期': 'po_date',
    '当前阶段': 'current_stage',
    '目前状态': 'status',
    '业务员': 'salesperson',
    '客户需求时间': 'customer_required_date',
    '客户需求日期': 'customer_required_date',
    '装配基地': 'base',
    '基地': 'base',
    'PMO': 'pmo',
    '项目名称': 'project_name',
    
    // 日期字段 - 需要处理换行符
    '2D出图\n/BOM': 'design_end',
    '2D出图/BOM': 'design_end',
    '设计完成时间': 'design_end',
    
    '外购件\n齐料时间': 'purchase_end',
    '外购件齐料时间': 'purchase_end',
    '采购完成时间': 'purchase_end',
    
    '加工件\n齐料时间': 'purchase_end',  // 合并到采购完成
    '加工件齐料时间': 'purchase_end',
    
    '仓库发料\n开始时间': 'material_issue_start',
    '仓库发料开始时间': 'material_issue_start',
    '发料开始时间': 'material_issue_start',
    
    '仓库发料\n完成时间': 'material_issue_end',
    '仓库发料完成时间': 'material_issue_end',
    '发料完成时间': 'material_issue_end',
    
    '机装\n开始时间': 'machine_install_start',
    '机装开始时间': 'machine_install_start',
    
    '机装\n完成时间': 'machine_install_end',
    '机装完成时间': 'machine_install_end',
    
    '电装\n开始时间': 'elec_install_start',
    '电装开始时间': 'elec_install_start',
    
    '电装\n完成时间': 'elec_install_end',
    '电装完成时间': 'elec_install_end',
    
    '总装\n完成时间': 'assembly_end',
    '总装完成时间': 'assembly_end',
    '装配完成时间': 'assembly_end',
    
    '调试\n开始时间': 'debug_start',
    '调试开始时间': 'debug_start',
    
    '调试\n完成时间': 'debug_end',
    '调试完成时间': 'debug_end',
    
    'FAT\n开始时间': 'fat_start',
    'FAT开始时间': 'fat_start',
    
    'FAT整改完成时间': 'fat_end',
    '检验/打包\n完成时间': 'pack_end',
    '检验/打包完成时间': 'pack_end',
    '打包完成时间': 'pack_end',
    
    '满足发货\n时间': 'ship_ready_date',
    '满足发货时间': 'ship_ready_date',
    '发货就绪日期': 'ship_ready_date',
    
    '计划\n发货时间': 'ship_plan_date',
    '计划发货时间': 'ship_plan_date',
    
    '备注': 'notes',
    '简称': 'short_name',
    '机型简称': 'machine_type'
};

/**
 * Excel 日期转换为 JS Date
 * @param {*} excelDate - Excel 日期值
 * @returns {string|null} - ISO 日期字符串 (YYYY-MM-DD) 或 null
 */
function excelDateToJSDate(excelDate) {
    if (!excelDate) return null;
    
    // 如果已经是 Date 对象
    if (excelDate instanceof Date) {
        if (isNaN(excelDate.getTime())) return null;
        return excelDate.toISOString().split('T')[0];
    }
    
    // 如果是字符串
    if (typeof excelDate === 'string') {
        const parsed = new Date(excelDate);
        if (!isNaN(parsed.getTime())) {
            return parsed.toISOString().split('T')[0];
        }
        return null;
    }
    
    // 如果是数字（Excel日期格式）
    if (typeof excelDate === 'number') {
        const excelEpoch = new Date(1899, 11, 30);
        const jsDate = new Date(excelEpoch.getTime() + excelDate * 24 * 60 * 60 * 1000);
        if (isNaN(jsDate.getTime())) return null;
        return jsDate.toISOString().split('T')[0];
    }
    
    return null;
}

/**
 * 解析表头（处理换行符）
 * @param {Array} headers - 原始表头数组
 * @returns {Object} - { 列索引: 数据库字段名 }
 */
function parseHeaderMapping(headers) {
    const mapping = {};
    
    headers.forEach((header, index) => {
        const headerStr = String(header || '').trim();
        
        // 直接匹配
        if (FIELD_MAPPING[headerStr]) {
            mapping[index] = FIELD_MAPPING[headerStr];
            return;
        }
        
        // 去除换行符后匹配
        const headerNoNewline = headerStr.replace(/\n/g, '');
        if (FIELD_MAPPING[headerNoNewline]) {
            mapping[index] = FIELD_MAPPING[headerNoNewline];
            return;
        }
        
        // 模糊匹配
        for (const [key, value] of Object.entries(FIELD_MAPPING)) {
            const keyNoNewline = key.replace(/\n/g, '');
            if (headerNoNewline.includes(keyNoNewline) || keyNoNewline.includes(headerNoNewline)) {
                if (headerNoNewline.length >= 2 && keyNoNewline.length >= 2) {
                    mapping[index] = value;
                    return;
                }
            }
        }
    });
    
    return mapping;
}

/**
 * 解析交付计划数据（针对实际文件格式优化）
 * @param {Object} sheet - 工作表对象
 * @returns {Object} - 解析结果
 */
function parseDeliverySheet(sheet) {
    const data = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    
    if (!data || data.length < 2) {
        return { headers: [], projects: [], totalRows: 0 };
    }
    
    // 第一行是表头
    const headers = data[0];
    const columnMapping = parseHeaderMapping(headers);
    
    console.log('检测到的字段映射:', columnMapping);
    
    const projects = [];
    
    // 处理 process_name 多列问题：第一个非空列作为原始工序名称，最后一个作为机型简称
    const processNameCols = Object.entries(columnMapping)
        .filter(([idx, field]) => field === 'process_name')
        .map(([idx]) => parseInt(idx))
        .sort((a, b) => a - b);

    // 从第二行开始是数据
    for (let i = 1; i < data.length; i++) {
        const row = data[i];
        if (!Array.isArray(row) || row.length === 0) continue;

        // 检查是否为空行（序号为空或合同名称为空）
        if (!row[0] && !row[6]) continue;

        const project = {};

        // 收集所有日期字段（外购件/加工件齐料时间取较晚者）
        const dateCandidates = {};
        Object.entries(columnMapping).forEach(([colIndex, fieldName]) => {
            // 跳过 process_name，稍后手动处理
            if (fieldName === 'process_name') return;

            const value = row[colIndex];

            // 日期字段转换
            if (fieldName.includes('_date') || fieldName.includes('_start') || fieldName.includes('_end')) {
                const parsedDate = excelDateToJSDate(value);
                if (parsedDate) {
                    if (!dateCandidates[fieldName] || parsedDate > dateCandidates[fieldName]) {
                        dateCandidates[fieldName] = parsedDate;
                    }
                }
            } else {
                project[fieldName] = value !== undefined ? value : null;
            }
        });
        // 合并日期字段到 project
        Object.assign(project, dateCandidates);

        // 手动处理 process_name 和 machine_type
        if (processNameCols.length > 0) {
            // process_name: 取第一个非空值（通常是原始工序名称）
            const originalName = processNameCols
                .map(idx => row[idx])
                .find(v => v !== undefined && v !== null && String(v).trim() !== '');
            if (originalName) {
                project.process_name = originalName;
            }

            // machine_type: 取最后一个列的值（通常是清洗后的标准机型名 / 机型简称）
            if (processNameCols.length > 1) {
                const lastCol = processNameCols[processNameCols.length - 1];
                const standardName = row[lastCol];
                if (standardName !== undefined && standardName !== null && String(standardName).trim() !== '') {
                    project.machine_type = standardName;
                }
            }
        }

        // 设置默认值
        project.quantity = project.quantity || 1;
        if (!project.region && project.line) {
            project.region = project.line;
        }

        // 全部保留（包括无合同号的未下单项目）
        projects.push(project);
    }
    
    return {
        headers,
        columnMapping,
        projects,
        totalRows: data.length - 1
    };
}

/**
 * 分析工作簿
 * @param {string} filePath - 文件路径
 * @returns {Object} - 分析结果
 */
function analyzeWorkbook(filePath) {
    const workbook = xlsx.readFile(filePath, { cellDates: true });
    const result = {
        sheetNames: workbook.SheetNames,
        detectedSheets: {
            internal: null,   // 对内交付计划
            external: null,   // 对外交付计划
            maintenance: null // 维护主计划
        },
        parseResults: {}
    };
    
    // 遍历所有工作表
    workbook.SheetNames.forEach(sheetName => {
        const sheet = workbook.Sheets[sheetName];
        
        // 检测工作表类型 - 优先精确匹配
        if (sheetName.includes('对内')) {
            result.detectedSheets.internal = sheetName;
            result.parseResults.internal = parseDeliverySheet(sheet);
        } else if (sheetName.includes('对外') || sheetName.includes('（外）')) {
            result.detectedSheets.external = sheetName;
            result.parseResults.external = parseDeliverySheet(sheet);
        } else if (sheetName.includes('维护')) {
            result.detectedSheets.maintenance = sheetName;
        }
    });
    
    // 如果没有识别到对内交付计划，但有交付计划相关表，使用第一个匹配的
    if (!result.detectedSheets.internal) {
        for (const sheetName of workbook.SheetNames) {
            if (sheetName.includes('交付') || sheetName.includes('计划')) {
                const sheet = workbook.Sheets[sheetName];
                result.detectedSheets.internal = sheetName;
                result.parseResults.internal = parseDeliverySheet(sheet);
                break;
            }
        }
    }
    
    return result;
}

/**
 * 验证分析结果
 * @param {Object} analysis - 分析结果
 * @returns {Object} - { valid: boolean, errors: [], warnings: [] }
 */
function validateAnalysis(analysis) {
    const errors = [];
    const warnings = [];
    
    const internalResult = analysis.parseResults.internal;
    const externalResult = analysis.parseResults.external;
    
    const hasInternalData = internalResult?.projects && internalResult.projects.length > 0;
    const hasExternalData = externalResult?.projects && externalResult.projects.length > 0;
    
    if (!hasInternalData && !hasExternalData) {
        errors.push('未检测到交付计划表或表中无有效数据');
    } else {
        // 检查关键字段 - 使用第一张有数据的表
        const checkResult = internalResult || externalResult;
        if (checkResult?.projects?.length > 0) {
            const firstProject = checkResult.projects[0];
            if (!firstProject.contract_no) {
                warnings.push('未识别到"合同名称/合同号"字段，请检查表头');
            }
            if (!firstProject.process_name) {
                warnings.push('未识别到"工序名称"字段');
            }
        }
        
        // 统计信息
        if (hasInternalData) {
            warnings.push(`对内交付计划: ${internalResult.projects.length} 个项目`);
        }
        if (hasExternalData) {
            warnings.push(`对外交付计划: ${externalResult.projects.length} 个项目`);
        }
    }
    
    return {
        valid: errors.length === 0,
        errors,
        warnings
    };
}

module.exports = {
    excelDateToJSDate,
    parseHeaderMapping,
    parseDeliverySheet,
    analyzeWorkbook,
    validateAnalysis,
    FIELD_MAPPING
};
