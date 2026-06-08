const db = require('./src/models/database');

console.log('=== 检查数据库 ===\n');

// 检查所有项目
const allProjects = db.getAllProjects();
console.log(`总项目数: ${allProjects.length}`);

if (allProjects.length > 0) {
  console.log('\n前5个项目:');
  allProjects.slice(0, 5).forEach(p => {
    console.log(`  - ${p.contract_no} | ${p.process_name} | 周次: ${p.week_number || '无'}`);
  });
  
  // 按周次分组
  const weekGroups = {};
  allProjects.forEach(p => {
    const week = p.week_number || '未分配';
    if (!weekGroups[week]) weekGroups[week] = [];
    weekGroups[week].push(p);
  });
  
  console.log('\n按周次分布:');
  Object.entries(weekGroups).forEach(([week, projects]) => {
    console.log(`  ${week}: ${projects.length} 个项目`);
  });
} else {
  console.log('\n数据库中没有项目数据！');
  console.log('需要先导入Excel数据文件。');
}

// 检查机型配置
const machineTypes = db.getAllMachineTypes ? db.getAllMachineTypes() : [];
console.log(`\n机型配置数: ${machineTypes.length}`);

// 检查人力配置
const manpower = db.getManpowerConfigs ? db.getManpowerConfigs() : [];
console.log(`人力配置数: ${manpower.length}`);
