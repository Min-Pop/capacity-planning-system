/**
 * 创建用户表
 */

exports.up = function(knex) {
  return knex.schema.createTable('users', table => {
    table.increments('id').primary();
    table.string('user_id').unique(); // 原 UUID
    table.string('username').unique().notNullable();
    table.string('password').notNullable();
    table.string('name');
    table.string('email');
    table.string('role').defaultTo('user'); // admin, manager, user
    table.string('department');
    table.string('status').defaultTo('active');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('users');
};
