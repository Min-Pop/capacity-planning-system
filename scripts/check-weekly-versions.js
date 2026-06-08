const db = require('../src/models/database');

// 检查周版本记录
const versions = db.getAllWeeklyVersions();
console.log('周版本记录数:', versions.length);
if (versions.length > 0) {
    console.log('\n所有周版本:');
    versions.forEach((v, i) => {
        console.log(`${i+1}. ${v.week_number} | ${v.project_count}个项目 | ${v.imported_at}`);
    });
}

// 检查所有项目的周次分布
const projects = db.getAllProjects();
const weekDist = {};
projects.forEach(p => {
    const w = p.week_number || '未知';
    weekDist[w] = (weekDist[w] || 0) + 1;
});
console.log('\n项目周次分布:', weekDist);
