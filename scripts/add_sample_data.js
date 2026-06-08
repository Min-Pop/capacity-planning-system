/**
 * 添加示例数据脚本
 */

const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../data/db.json');

// 生成 UUID
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// 读取数据库
function readDB() {
  try {
    const data = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('读取数据库失败:', error);
    return null;
  }
}

// 写入数据库
function writeDB(data) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error('写入数据库失败:', error);
    return false;
  }
}

// 生成示例项目数据
function generateSampleProjects() {
  const projects = [];
  const machines = ['焊接机', '叠片机', '卷绕机', '注液机', '封装机'];
  const bases = ['huizhou', 'liyang'];
  const regions = ['华南区', '华东区'];
  const stages = ['design', 'purchase', 'machine_install', 'elec_install', 'debug', 'shipped'];
  const customers = ['宁德时代', '比亚迪', '中创新航', '亿纬锂能', '欣旺达'];
  
  for (let i = 1; i <= 50; i++) {
    const machine = machines[Math.floor(Math.random() * machines.length)];
    const base = bases[Math.floor(Math.random() * bases.length)];
    const stage = stages[Math.floor(Math.random() * stages.length)];
    const customer = customers[Math.floor(Math.random() * customers.length)];
    
    // 根据阶段设置日期
    const now = new Date();
    const poDate = new Date(now);
    poDate.setDate(poDate.getDate() - Math.floor(Math.random() * 180));
    
    const project = {
      id: generateUUID(),
      contract_no: `CNT${2026}${String(i).padStart(4, '0')}`,
      customer: customer,
      region: regions[bases.indexOf(base)],
      process_name: machine,
      machine_type: machine,
      base: base,
      quantity: Math.floor(Math.random() * 10) + 1,
      po_date: poDate.toISOString().split('T')[0],
      stage: stage,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    // 根据阶段设置时间
    if (stage === 'design' || stage === 'purchase' || stage === 'machine_install' || 
        stage === 'elec_install' || stage === 'debug' || stage === 'shipped') {
      const designEnd = new Date(poDate);
      designEnd.setDate(designEnd.getDate() + 30);
      project.design_end = designEnd.toISOString().split('T')[0];
    }
    
    if (stage === 'purchase' || stage === 'machine_install' || stage === 'elec_install' || 
        stage === 'debug' || stage === 'shipped') {
      const purchaseEnd = new Date(project.design_end);
      purchaseEnd.setDate(purchaseEnd.getDate() + 45);
      project.purchase_end = purchaseEnd.toISOString().split('T')[0];
    }
    
    if (stage === 'machine_install' || stage === 'elec_install' || stage === 'debug' || stage === 'shipped') {
      const machineStart = new Date(project.purchase_end);
      machineStart.setDate(machineStart.getDate() + 5);
      project.machine_install_start = machineStart.toISOString().split('T')[0];
      
      const machineEnd = new Date(machineStart);
      machineEnd.setDate(machineEnd.getDate() + 30);
      project.machine_install_end = machineEnd.toISOString().split('T')[0];
    }
    
    if (stage === 'elec_install' || stage === 'debug' || stage === 'shipped') {
      const elecStart = new Date(project.machine_install_end);
      elecStart.setDate(elecStart.getDate() + 2);
      project.elec_install_start = elecStart.toISOString().split('T')[0];
      
      const elecEnd = new Date(elecStart);
      elecEnd.setDate(elecEnd.getDate() + 15);
      project.elec_install_end = elecEnd.toISOString().split('T')[0];
    }
    
    if (stage === 'debug' || stage === 'shipped') {
      const debugStart = new Date(project.elec_install_end);
      debugStart.setDate(debugStart.getDate() + 2);
      project.debug_start = debugStart.toISOString().split('T')[0];
      
      const debugEnd = new Date(debugStart);
      debugEnd.setDate(debugEnd.getDate() + 20);
      project.debug_end = debugEnd.toISOString().split('T')[0];
    }
    
    if (stage === 'shipped') {
      const shipDate = new Date(project.debug_end);
      shipDate.setDate(shipDate.getDate() + 5);
      project.ship_plan_date = shipDate.toISOString().split('T')[0];
      project.actual_ship_date = shipDate.toISOString().split('T')[0];
    } else {
      const shipPlan = new Date(project.debug_end || now);
      shipPlan.setDate(shipPlan.getDate() + 30);
      project.ship_plan_date = shipPlan.toISOString().split('T')[0];
    }
    
    projects.push(project);
  }
  
  return projects;
}

// 生成人力配置数据
function generateManpowerConfig() {
  const configs = [];
  const bases = ['huizhou', 'liyang'];
  const stages = ['design', 'purchase', 'machine_install', 'elec_install', 'debug'];
  const baseNames = { huizhou: '惠州', liyang: '溧阳' };
  const stageNames = {
    design: '设计',
    purchase: '采购',
    machine_install: '机装',
    elec_install: '电装',
    debug: '调试'
  };
  
  bases.forEach(base => {
    stages.forEach(stage => {
      configs.push({
        id: generateUUID(),
        base: base,
        base_name: baseNames[base],
        stage: stage,
        stage_name: stageNames[stage],
        current_count: Math.floor(Math.random() * 50) + 20,
        required_count: Math.floor(Math.random() * 20) + 30,
        month: new Date().getMonth() + 1,
        year: 2026,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    });
  });
  
  return configs;
}

// 主函数
function main() {
  console.log('开始添加示例数据...');
  
  const db = readDB();
  if (!db) {
    console.error('无法读取数据库');
    process.exit(1);
  }
  
  // 添加示例项目
  console.log('生成示例项目数据...');
  const projects = generateSampleProjects();
  db.projects = projects;
  console.log(`已生成 ${projects.length} 个示例项目`);
  
  // 添加人力配置
  console.log('生成人力配置数据...');
  const manpower = generateManpowerConfig();
  db.manpowerConfig = manpower;
  console.log(`已生成 ${manpower.length} 条人力配置`);
  
  // 保存
  if (writeDB(db)) {
    console.log('示例数据添加成功！');
    console.log(`项目数: ${db.projects.length}`);
    console.log(`人力配置数: ${db.manpowerConfig.length}`);
    console.log(`用户数: ${db.users.length}`);
    console.log(`机型数: ${db.machineTypes.length}`);
  } else {
    console.error('保存数据失败');
    process.exit(1);
  }
}

main();
