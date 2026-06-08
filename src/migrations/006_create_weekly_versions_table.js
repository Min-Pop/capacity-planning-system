/**
 * 创建周版本记录表
 */

exports.up = function(knex) {
  return knex.schema.createTable('weekly_versions', table => {
    table.increments('id').primary();
    table.string('version_id').unique(); // 原 UUID
    
    table.string('week_number').notNullable(); // 格式: YYYY-Www
    table.integer('data_version').defaultTo(1);
    table.integer('project_count').defaultTo(0);
    table.string('imported_by'); // 导入人
    table.text('notes');
    table.timestamp('imported_at').defaultTo(knex.fn.now());
    
    // 唯一约束
    table.unique(['week_number', 'data_version']);
    
    // 索引
    table.index('week_number');
    table.index('imported_at');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('weekly_versions');
};
