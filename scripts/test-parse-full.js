/**
 * 完整解析测试 - 验证解析结果是否正确
 */
const xlsx = require('xlsx');
const path = require('path');
const { analyzeWorkbook } = require('../src/utils/excel-real');

const filePath = path.join(__dirname, '..', '每周二：更新各项目内（外）交付计划.xlsx');

console.log('========================================');
console.log('完整解析测试');
console.log('========================================\n');

try {
    // 使用 analyzeWorkbook 解析
    const result = analyzeWorkbook(filePath);
    
    console.log('工作表:', result.sheetNames);
    console.log('检测到的表:', result.detectedSheets);
    console.log('');
    
    // 对内交付计划
    if (result.parseResults.internal) {
        const internal = result.parseResults.internal;
        console.log('=== 对内交付计划汇总 ===');
        console.log('总数据行:', internal.totalRows);
        console.log('解析出项目数:', internal.projects.length);
        console.log('列映射:', Object.keys(internal.columnMapping).length, '个字段');
        
        // 显示字段映射
        console.log('\n字段映射详情:');
        Object.entries(internal.columnMapping).forEach(([col, field]) => {
            const header = internal.headers[col];
            console.log(`  列${col} [${header}] -> ${field}`);
        });
        
        // 显示前3条数据
        console.log('\n前3条解析数据:');
        internal.projects.slice(0, 3).forEach((proj, idx) => {
            console.log(`\n  项目 ${idx + 1}:`);
            console.log(`    合同名称: ${proj.contract_no}`);
            console.log(`    工序名称: ${proj.process_name}`);
            console.log(`    区域/拉线: ${proj.region}`);
            console.log(`    机装开始: ${proj.machine_install_start}`);
            console.log(`    机装完成: ${proj.machine_install_end}`);
            console.log(`    电装开始: ${proj.elec_install_start}`);
            console.log(`    电装完成: ${proj.elec_install_end}`);
            console.log(`    调试完成: ${proj.debug_end}`);
            console.log(`    计划发货: ${proj.ship_plan_date}`);
        });
        
        // 检查数据完整性
        console.log('\n数据完整性检查:');
        const checks = {
            '有合同名称': internal.projects.filter(p => p.contract_no).length,
            '有工序名称': internal.projects.filter(p => p.process_name).length,
            '有区域': internal.projects.filter(p => p.region).length,
            '有机装开始': internal.projects.filter(p => p.machine_install_start).length,
            '有机装完成': internal.projects.filter(p => p.machine_install_end).length,
            '有电装开始': internal.projects.filter(p => p.elec_install_start).length,
            '有电装完成': internal.projects.filter(p => p.elec_install_end).length,
            '有调试完成': internal.projects.filter(p => p.debug_end).length,
            '有计划发货': internal.projects.filter(p => p.ship_plan_date).length,
        };
        Object.entries(checks).forEach(([key, count]) => {
            console.log(`  ${key}: ${count}/${internal.projects.length}`);
        });
    }
    
    // 对（外）交付计划
    if (result.parseResults.external) {
        const external = result.parseResults.external;
        console.log('\n\n=== 对（外）交付计划汇总 ===');
        console.log('总数据行:', external.totalRows);
        console.log('解析出项目数:', external.projects.length);
        
        console.log('\n前3条解析数据:');
        external.projects.slice(0, 3).forEach((proj, idx) => {
            console.log(`\n  项目 ${idx + 1}:`);
            console.log(`    合同号: ${proj.contract_no}`);
            console.log(`    工序名称: ${proj.process_name}`);
            console.log(`    区域/拉线: ${proj.region}`);
        });
    }
    
} catch (error) {
    console.error('测试失败:', error.message);
    console.error(error.stack);
}
