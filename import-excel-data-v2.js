const xlsx = require('xlsx');
const db = require('./src/models/database');

console.log('=== Excel数据提取导入程序 V2 ===\n');

// 先清空现有项目
console.log('清空现有项目数据...');
db.clearAllProjects();
console.log('已清空\n');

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
  const projects = [];
  
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (!row || row.length < 7) continue;
    
    // 合同号在第7列(索引6)，工序名称在第6列(索引5)
    const contractNo = row[6] ? String(row[6]).trim() : '';
    const processName = row[5] ? String(row[5]).trim() : '';
    
    // 过滤无效数据
    if (!contractNo || contractNo === '合同名称' || !contractNo.match(/DX/)) continue;
    
    const project = {
      contract_no: contractNo,
      process_name: processName,
      region: '惠州',
      base: '惠州',
      customer: row[1] ? String(row[1]).trim() : '',
      current_stage: 'design',
      week_number: weekNumber,
      imported_at: new Date().toISOString()
    };
    
    // 判断区域
    const areaInfo = row[2] ? String(row[2]).toLowerCase() : '';
    if (areaInfo.includes('溧阳') || areaInfo.includes('liyang')) {
      project.region = '溧阳';
      project.base = '溧阳';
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
  
  let totalImported = 0;
  const allProjects = [];
  
  for (const file of files) {
    console.log(`--- 处理: ${file.path} ---`);
    
    const data = readExcelFile(file.path);
    if (!data) continue;
    
    const projects = parseProjects(data, file.week);
    console.log(`解析出 ${projects.length} 个项目`);
    
    if (projects.length > 0) {
      console.log('示例:', projects.slice(0, 3).map(p => `${p.contract_no}(${p.process_name})`).join(', '));
      allProjects.push(...projects);
    }
  }
  
  console.log(`\n总计解析: ${allProjects.length} 个项目`);
  
  // 批量插入
  if (allProjects.length > 0) {
    console.log('\n开始批量导入...');
    try {
      const result = db.batchCreateProjects(allProjects);
      console.log(`成功导入: ${result.length} 个项目`);
    } catch (e) {
      console.error('批量导入失败:', e.message);
      // 逐个导入作为后备
      console.log('尝试逐个导入...');
      let imported = 0;
      for (const project of allProjects) {
        try {
          db.createProject(project);
          imported++;
        } catch (e2) {
          // 忽略单条错误
        }
      }
      console.log(`逐个导入成功: ${imported}`);
    }
  }
  
  console.log('\n=== 导入完成 ===');
  
  // 最终统计
  const finalProjects = db.getAllProjects();
  console.log(`数据库项目总数: ${finalProjects.length}`);
  
  const weekGroups = {};
  finalProjects.forEach(p => {
    const week = p.week_number || '未分配';
    weekGroups[week] = (weekGroups[week] || 0) + 1;
  });
  
  console.log('\n周次分布:');
  Object.entries(weekGroups).sort().forEach(([week, count]) => {
    console.log(`  ${week}: ${count} 个项目`);
  });
}

main().catch(console.error);
