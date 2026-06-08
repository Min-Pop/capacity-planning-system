const db = require('../src/models/database');
const projects = db.getAllProjects();
console.log('数据库中的项目数:', projects.length);
if (projects.length > 0) {
    console.log('\n前5条数据:');
    projects.slice(0, 5).forEach((p, i) => {
        console.log(`${i+1}. ${p.contract_no} | ${p.process_name} | ${p.region} | 周次:${p.week_number}`);
    });
    // 按周次统计
    const weekStats = {};
    projects.forEach(p => {
        const week = p.week_number || '未知';
        weekStats[week] = (weekStats[week] || 0) + 1;
    });
    console.log('\n按周次统计:');
    Object.entries(weekStats).forEach(([week, count]) => {
        console.log(`  ${week}: ${count} 个项目`);
    });
} else {
    console.log('数据库为空');
}
