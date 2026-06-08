/**
 * 创建周报表
 */

exports.up = function(knex) {
  return knex.schema.createTable('weekly_reports', table => {
    table.increments('id').primary();
    table.string('report_id').unique(); // 原 UUID
    
    table.string('week_number').notNullable();
    table.string('title');
    table.text('content'); // JSON: report content
    table.text('changes'); // JSON: changes from previous week
    table.text('summary'); // 文本摘要
    table.string('generated_by');
    table.timestamp('generated_at').defaultTo(knex.fn.now());
    
    // 索引
    table.index('week_number');
    table.index('generated_at');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('weekly_reports');
};
