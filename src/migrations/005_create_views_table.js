/**
 * 创建视图配置表
 */

exports.up = function(knex) {
  return knex.schema.createTable('views', table => {
    table.increments('id').primary();
    table.string('view_id').unique(); // 原 UUID
    
    table.string('name').notNullable();
    table.text('description');
    table.text('layout'); // JSON: GridStack layout config
    table.text('charts'); // JSON: chart configurations
    table.text('filters'); // JSON: default filters
    table.boolean('is_default').defaultTo(false);
    table.string('view_type').defaultTo('mixed'); // capacity, manpower, mixed
    
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // 索引
    table.index('is_default');
    table.index('view_type');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('views');
};
