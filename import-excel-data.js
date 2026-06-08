const xlsx = require('xlsx');
const db = require('./src/models/database');

console.log('=== Excel数据提取导入程序（完整版） ===\n');

// 字段映射（中文表头 -> 数据库字段）
const FIELD_MAPPING = {
    '序号': 'seq_no',
    '客户': 'customer',
    '区域/拉线': 'line',
    '区域': 'region',
    '拉线': 'line',
    '批次': 'batch',
    '效率\n（PPM）': 'efficiency',
    '效率（PPM）': 'efficiency',
    '工序名称': 'process_name',
    '合同名称': 'contract_no',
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
    
    // 日期字段
    '2D出图\n/BOM': 'design_end',
    '2D出图/BOM': 'design_end',
    '设计完成时间': 'design_end',
    
    '外购件\n齐料时间': 'purchase_end',
    '外购件齐料时间': 'purchase_end',
    '采购完成时间': 'purchase_end',
    '加工件\n齐料时间': 'purchase_end',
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
    '计划发货日期': 'ship_plan_date',
    
    '备注': 'notes',
    '简称': 'short_name'
};

/**
 * Excel 日期转换为 JS Date
 */
function excelDateToJSDate(excelDate) {
    if (!excelDate) return null;
    
    if (excelDate instanceof Date) {
        if (isNaN(excelDate.getTime())) return null;
        return excelDate.toISOString().split('T')[0];
    }
    
    if (typeof excelDate === 'string') {
        const parsed = new Date(excelDate);
        if (!isNaN(parsed.getTime())) {
            return parsed.toISOString().split('T')[0];
        }
        return null;
    }
    
    if (typeof excelDate === 'number') {
        const excelEpoch = new Date(1899, 11, 30);
        const jsDate = new Date(excelEpoch.getTime() + excelDate * 24 * 60 * 60 * 1000);
        if (isNaN(jsDate.getTime())) return null;
        return jsDate.toISOString().split('T')[0];
    }
    
    return null;
}

/**
 * 解析表头映射
 */
function parseHeaderMapping(headers) {
    const mapping = {};
    
    headers.forEach((header, index) => {
        const headerStr = String(header || '').trim();
        
        if (FIELD_MAPPING[headerStr]) {
            mapping[index] = FIELD_MAPPING[headerStr];
            return;
        }
        
        const headerNoNewline = headerStr.replace(/\n/g, '');
        if (FIELD_MAPPING[headerNoNewline]) {
            mapping[index] = FIELD_MAPPING[headerNoNewline];
            return;
        }
        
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

function readExcelFile(filePath) {
    try {
        const workbook = xlsx.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        return xlsx.utils.sheet_to_json(worksheet, { header: 1 });
    } catch (error) {
        console.error('读取失败:', error.message);
        return null;
    }
}

function parseProjects(data, weekNumber) {
    if (!data || data.length < 2) {
        console.log('数据不足');
        return [];
    }
    
    const headers = data[0];
    const columnMapping = parseHeaderMapping(headers);
    
    console.log('检测到的字段映射:');
    Object.entries(columnMapping).forEach(([idx, field]) => {
        console.log(`  列${idx}: ${field}`);
    });
    
    const projects = [];
    const dateFields = [
        'design_end', 'purchase_end', 'material_issue_start', 'material_issue_end',
        'machine_install_start', 'machine_install_end', 'elec_install_start', 'elec_install_end',
        'assembly_end', 'debug_start', 'debug_end', 'fat_start', 'fat_end', 
        'pack_end', 'ship_ready_date', 'ship_plan_date', 'po_date', 'customer_required_date'
    ];
    
    for (let i = 1; i < data.length; i++) {
        const row = data[i];
        if (!Array.isArray(row) || row.length === 0) continue;
        if (!row[0] && !row[6]) continue;
        
        const project = {
            week_number: weekNumber,
            imported_at: new Date().toISOString()
        };
        
        // 映射所有字段
        Object.entries(columnMapping).forEach(([colIndex, fieldName]) => {
            let value = row[colIndex];
            
            // 日期字段转换
            if (dateFields.includes(fieldName)) {
                value = excelDateToJSDate(value);
            } else if (value != null) {
                value = String(value).trim();
            }
            
            project[fieldName] = value;
        });
        
        // 过滤无效数据
        if (!project.contract_no || project.contract_no === '合同名称') continue;
        if (!project.contract_no.match(/DX|JS/)) continue;
        
        // 判断区域：从装配基地(base)获取区域(惠州/溧阳)
        const baseInfo = String(project.base || '').toLowerCase();
        if (baseInfo.includes('溧阳') || baseInfo.includes('liyang')) {
            project.region = '溧阳';
        } else {
            project.region = '惠州';
        }
        
        // 拉线信息
        if (!project.line) {
            project.line = '/';
        }
        
        // 默认当前阶段
        if (!project.current_stage) {
            project.current_stage = 'design';
        }
        
        projects.push(project);
    }
    
    return projects;
}

async function main() {
    const files = [
        { path: '../每周二：更新各项目内（外）交付计划0327.xlsx', week: '2026-W13' },
        { path: '../每周二：更新各项目内（外）交付计划0402.xlsx', week: '2026-W14' }
    ];
    
    // 清空现有数据重新导入
    console.log('清空现有项目数据...');
    db.clearAllProjects();
    
    let totalImported = 0;
    
    for (const file of files) {
        console.log(`\n--- 处理: ${file.path} ---`);
        
        const data = readExcelFile(file.path);
        if (!data) continue;
        
        const projects = parseProjects(data, file.week);
        console.log(`解析出 ${projects.length} 个项目`);
        
        if (projects.length > 0) {
            // 显示示例数据（包含日期）
            const sample = projects.slice(0, 2).map(p => ({
                contract_no: p.contract_no,
                process_name: p.process_name,
                design_end: p.design_end,
                machine_install_end: p.machine_install_end,
                debug_end: p.debug_end,
                ship_plan_date: p.ship_plan_date
            }));
            console.log('示例项目:', JSON.stringify(sample, null, 2));
            
            // 批量导入
            const result = db.batchCreateProjects(projects);
            console.log(`成功导入: ${result.imported} 个项目`);
            totalImported += result.imported;
        }
    }
    
    console.log('\n=== 导入完成 ===');
    console.log(`总计导入: ${totalImported} 个项目`);
    
    // 最终统计
    const allProjects = db.getAllProjects();
    console.log(`\n数据库项目总数: ${allProjects.length}`);
    
    const weekGroups = {};
    allProjects.forEach(p => {
        const week = p.week_number || '未分配';
        weekGroups[week] = (weekGroups[week] || 0) + 1;
    });
    
    console.log('\n周次分布:');
    Object.entries(weekGroups).sort().forEach(([week, count]) => {
        console.log(`  ${week}: ${count} 个项目`);
    });
    
    // 显示有日期的项目数
    const withDates = allProjects.filter(p => p.ship_plan_date || p.debug_end).length;
    console.log(`\n包含日期的项目: ${withDates} 个`);
}

main().catch(console.error);
