/**
 * 创建项目表
 */

exports.up = function(knex) {
  return knex.schema.createTable('projects', table => {
    table.increments('id').primary();
    table.string('project_id').unique(); // 原 UUID
    
    // 基本信息
    table.string('contract_no').unique().notNullable();
    table.string('region'); // 区域/拉线
    table.string('process_name'); // 工序名称
    table.string('customer'); // 客户
    table.string('batch'); // 批次
    table.string('efficiency'); // 效率
    table.string('base'); // 基地
    table.string('pmo'); // PMO负责人
    table.string('project_name'); // 项目名称
    
    // 外键关联
    table.integer('machine_type_id').unsigned().references('id').inTable('machine_types');
    
    // 数量
    table.integer('quantity').defaultTo(1);
    
    // 各阶段日期
    table.date('po_date'); // PO日期
    table.date('design_start');
    table.date('design_end');
    table.date('purchase_end');
    table.date('material_issue_start');
    table.date('material_issue_end');
    table.date('machine_install_start');
    table.date('machine_install_end');
    table.date('elec_install_start');
    table.date('elec_install_end');
    table.date('assembly_end');
    table.date('debug_end');
    table.date('fat_start');
    table.date('fat_end');
    table.date('pack_end');
    table.date('ship_ready_date');
    table.date('ship_plan_date'); // 计划发货时间
    table.date('customer_required_date'); // 客户要求日期
    
    // 状态和阶段
    table.string('current_stage');
    table.string('status');
    table.string('salesperson');
    
    // 周次和版本
    table.string('week_number'); // 格式: YYYY-Www
    table.integer('data_version').defaultTo(1);
    table.timestamp('imported_at');
    
    // 时间戳
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // 索引
    table.index('week_number');
    table.index('base');
    table.index('contract_no');
    table.index('machine_type_id');
    table.index('region');
    table.index(['week_number', 'base']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('projects');
};
