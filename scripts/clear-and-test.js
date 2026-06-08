/**
 * 清理数据并测试导入
 */
const db = require('../src/models/database');
const { analyzeWorkbook } = require('../src/utils/excel-real');
const path = require('path');

const filePath = path.join(__dirname, '..', '每周二：更新各项目内（外）交付计划.xlsx');

console.log('========================================');
console.log('清理数据并测试导入');
console.log('========================================\n');

// 1. 查看当前数据
const beforeProjects = db.getAllProjects();
console.log('导入前项目数:', beforeProjects.length);

// 2. 按周次清理数据（如果有）
const testWeek = '2026-W14';
const deleted = db.deleteProjectsByWeek(testWeek);
console.log(`清理周次 ${testWeek} 的数据:`, deleted, '个项目');

// 3. 分析文件
console.log('\n分析文件中...');
const analysis = analyzeWorkbook(filePath);

const internalResult = analysis.parseResults.internal;
const externalResult = analysis.parseResults.external;

console.log('对内交付计划:', internalResult?.projects?.length || 0, '个项目');
console.log('对外交付计划:', externalResult?.projects?.length || 0, '个项目');

// 4. 合并并去重
const allProjects = [];
if (internalResult?.projects) {
    internalResult.projects.forEach(proj => {
        proj.sheet_source = '对内交付计划';
        allProjects.push(proj);
    });
}
if (externalResult?.projects) {
    externalResult.projects.forEach(proj => {
        proj.sheet_source = '对外交付计划';
        allProjects.push(proj);
    });
}

// 去重
const seen = new Set();
const uniqueProjects = allProjects.filter(proj => {
    const key = `${proj.contract_no}|${proj.process_name}|${proj.region}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
});

console.log('去重前:', allProjects.length, '个项目');
console.log('去重后:', uniqueProjects.length, '个项目');
console.log('重复数:', allProjects.length - uniqueProjects.length);

// 5. 导入数据
console.log('\n导入数据中...');
let imported = 0;
for (const proj of uniqueProjects) {
    proj.week_number = testWeek;
    proj.data_version = 1;
    proj.imported_at = new Date().toISOString();
    db.createProject(proj);
    imported++;
}

// 6. 验证导入结果
const afterProjects = db.getAllProjects();
const weekProjects = db.getProjectsByWeek(testWeek);

console.log('\n导入完成!');
console.log('总项目数:', afterProjects.length);
console.log(`周次 ${testWeek} 项目数:`, weekProjects.length);
console.log('导入成功:', imported, '个项目');

// 7. 显示前3条数据
console.log('\n前3条导入数据:');
weekProjects.slice(0, 3).forEach((p, i) => {
    console.log(`  ${i+1}. ${p.contract_no} | ${p.process_name} | ${p.region}`);
});

console.log('\n✅ 测试完成!');
