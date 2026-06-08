/**
 * 创建机型表
 */

exports.up = function(knex) {
  return knex.schema.createTable('machine_types', table => {
    table.increments('id').primary();
    table.string('type_id').unique(); // 原 UUID
    table.string('name').notNullable();
    table.text('keywords'); // JSON array of keywords
    table.text('description');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('machine_types');
};
