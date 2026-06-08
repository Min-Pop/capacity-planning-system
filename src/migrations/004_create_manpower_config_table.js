/**
 * 创建人力配置表
 */

exports.up = function(knex) {
  return knex.schema.createTable('manpower_config', table => {
    table.increments('id').primary();
    table.string('config_id').unique(); // 原 UUID
    
    table.string('base').notNullable(); // 基地
    table.string('month'); // 月份 (YYYY-MM)
    table.string('stage_code').notNullable(); // 阶段代码: design, machine, elec, debug, ship
    table.string('stage_name'); // 阶段名称
    table.float('manpower_per_machine').defaultTo(0); // 单机人力需求
    table.integer('current_manpower').defaultTo(0); // 现有人力
    table.text('notes'); // 备注
    
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // 唯一约束：每个基地每个阶段只有一条配置
    table.unique(['base', 'month', 'stage_code']);
    
    // 索引
    table.index('base');
    table.index('stage_code');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('manpower_config');
};
