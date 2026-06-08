/**
 * JSON 到 SQLite 数据迁移脚本
 * 用法: node scripts/migrate-json-to-sqlite.js
 */

const fs = require('fs');
const path = require('path');

// 使用 Knex 连接数据库
const knex = require('knex')({
  client: 'sqlite3',
  connection: {
    filename: path.join(__dirname, '..', 'data', 'app.db')
  },
  useNullAsDefault: true
});

async function migrate() {
  console.log('=====================================');
  console.log('开始数据迁移: JSON -> SQLite');
  console.log('=====================================\n');
  
  try {
    // 读取 JSON 数据
    const jsonPath = path.join(__dirname, '..', 'data', 'db.json');
    if (!fs.existsSync(jsonPath)) {
      console.error('错误: 找不到 db.json 文件');
      process.exit(1);
    }
    
    const jsonData = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    console.log('✓ 已读取 db.json\n');
    
    // 1. 迁移用户数据
    if (jsonData.users?.length > 0) {
      console.log(`迁移 ${jsonData.users.length} 个用户...`);
      const users = jsonData.users.map(u => ({
        user_id: u.id,
        username: u.username,
        password: u.password,
        name: u.name,
        email: u.email,
        role: u.role || 'user',
        department: u.department,
        status: u.status || 'active',
        created_at: u.created_at || new Date().toISOString()
      }));
      
      await knex('users').insert(users);
      console.log('✓ 用户数据迁移完成\n');
    }
    
    // 2. 迁移机型数据
    if (jsonData.machineTypes?.length > 0) {
      console.log(`迁移 ${jsonData.machineTypes.length} 个机型...`);
      const types = jsonData.machineTypes.map(t => ({
        type_id: t.id,
        name: t.name || t.type_name,
        keywords: JSON.stringify(t.keywords || []),
        description: t.description,
        created_at: t.created_at || new Date().toISOString(),
        updated_at: t.updated_at || new Date().toISOString()
      }));
      
      await knex('machine_types').insert(types);
      console.log('✓ 机型数据迁移完成\n');
    }
    
    // 3. 迁移项目数据
    if (jsonData.projects?.length > 0) {
      console.log(`迁移 ${jsonData.projects.length} 个项目...`);
      
      // 批量处理，每批 100 条
      const batchSize = 100;
      for (let i = 0; i < jsonData.projects.length; i += batchSize) {
        const batch = jsonData.projects.slice(i, i + batchSize);
        
        const projects = batch.map(p => ({
          project_id: p.id,
          contract_no: p.contract_no,
          region: p.region,
          process_name: p.process_name,
          customer: p.customer,
          batch: p.batch,
          efficiency: p.efficiency,
          base: p.base,
          pmo: p.pmo,
          project_name: p.project_name,
          quantity: p.quantity || 1,
          po_date: p.po_date,
          design_start: p.design_start,
          design_end: p.design_end,
          purchase_end: p.purchase_end,
          material_issue_start: p.material_issue_start,
          material_issue_end: p.material_issue_end,
          machine_install_start: p.machine_install_start,
          machine_install_end: p.machine_install_end,
          elec_install_start: p.elec_install_start,
          elec_install_end: p.elec_install_end,
          assembly_end: p.assembly_end,
          debug_end: p.debug_end,
          fat_start: p.fat_start,
          fat_end: p.fat_end,
          pack_end: p.pack_end,
          ship_ready_date: p.ship_ready_date,
          ship_plan_date: p.ship_plan_date,
          customer_required_date: p.customer_required_date,
          current_stage: p.current_stage,
          status: p.status,
          salesperson: p.salesperson,
          week_number: p.week_number,
          data_version: p.data_version || 1,
          imported_at: p.imported_at || new Date().toISOString(),
          created_at: p.imported_at || new Date().toISOString()
        }));
        
        await knex('projects').insert(projects);
        console.log(`  已迁移 ${Math.min(i + batchSize, jsonData.projects.length)}/${jsonData.projects.length}`);
      }
      console.log('✓ 项目数据迁移完成\n');
    }
    
    // 4. 迁移人力配置
    if (jsonData.manpowerConfig?.length > 0) {
      console.log(`迁移 ${jsonData.manpowerConfig.length} 条人力配置...`);
      const configs = jsonData.manpowerConfig.map(c => ({
        config_id: c.id,
        base: c.base,
        month: c.month,
        stage_code: c.stage_code,
        stage_name: c.stage_name,
        manpower_per_machine: c.manpower_per_machine,
        current_manpower: c.current_manpower,
        notes: c.notes,
        created_at: c.created_at || new Date().toISOString(),
        updated_at: c.updated_at || new Date().toISOString()
      }));
      
      await knex('manpower_config').insert(configs);
      console.log('✓ 人力配置迁移完成\n');
    }
    
    // 5. 迁移视图配置
    if (jsonData.views?.length > 0) {
      console.log(`迁移 ${jsonData.views.length} 个视图...`);
      const views = jsonData.views.map(v => ({
        view_id: v.id,
        name: v.name,
        description: v.description,
        layout: JSON.stringify(v.layout || {}),
        charts: JSON.stringify(v.charts || []),
        filters: JSON.stringify(v.filters || {}),
        is_default: v.is_default || false,
        view_type: v.view_type || 'mixed',
        created_at: v.created_at || new Date().toISOString(),
        updated_at: v.updated_at || new Date().toISOString()
      }));
      
      await knex('views').insert(views);
      console.log('✓ 视图配置迁移完成\n');
    }
    
    // 6. 迁移周版本记录
    if (jsonData.weeklyVersions?.length > 0) {
      console.log(`迁移 ${jsonData.weeklyVersions.length} 条周版本...`);
      const versions = jsonData.weeklyVersions.map(v => ({
        version_id: v.id,
        week_number: v.week_number,
        data_version: v.data_version || 1,
        project_count: v.project_count || 0,
        imported_by: v.imported_by,
        notes: v.notes,
        imported_at: v.imported_at || v.created_at || new Date().toISOString()
      }));
      
      await knex('weekly_versions').insert(versions);
      console.log('✓ 周版本记录迁移完成\n');
    }
    
    // 7. 迁移周报
    if (jsonData.weeklyReports?.length > 0) {
      console.log(`迁移 ${jsonData.weeklyReports.length} 条周报...`);
      const reports = jsonData.weeklyReports.map(r => ({
        report_id: r.id,
        week_number: r.week_number,
        title: r.title,
        content: JSON.stringify(r.content || {}),
        changes: JSON.stringify(r.changes || {}),
        summary: r.summary,
        generated_by: r.generated_by,
        generated_at: r.generated_at || r.created_at || new Date().toISOString()
      }));
      
      await knex('weekly_reports').insert(reports);
      console.log('✓ 周报迁移完成\n');
    }
    
    console.log('=====================================');
    console.log('✅ 数据迁移完成!');
    console.log('=====================================');
    
    // 统计信息
    const stats = await knex('sqlite_master')
      .where('type', 'table')
      .whereNotLike('name', 'sqlite_%')
      .whereNotLike('name', 'knex_%')
      .select('name');
    
    console.log('\n数据库表:');
    for (const table of stats) {
      const count = await knex(table.name).count('* as count').first();
      console.log(`  - ${table.name}: ${count.count} 条记录`);
    }
    
  } catch (error) {
    console.error('\n❌ 迁移失败:', error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await knex.destroy();
  }
}

// 运行迁移
migrate();
