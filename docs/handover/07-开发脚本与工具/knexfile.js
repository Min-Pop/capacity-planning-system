/**
 * Knex.js 配置文件
 * 数据库: SQLite3
 */

const path = require('path');

module.exports = {
  development: {
    client: 'sqlite3',
    connection: {
      filename: path.join(__dirname, 'data', 'app.db')
    },
    useNullAsDefault: true,
    migrations: {
      directory: path.join(__dirname, 'src', 'migrations'),
      tableName: 'knex_migrations'
    },
    seeds: {
      directory: path.join(__dirname, 'src', 'seeds')
    },
    pool: {
      afterCreate: (conn, done) => {
        // 启用外键约束
        conn.run('PRAGMA foreign_keys = ON', done);
      }
    }
  },
  
  production: {
    client: 'sqlite3',
    connection: {
      filename: path.join(__dirname, 'data', 'app.db')
    },
    useNullAsDefault: true,
    migrations: {
      directory: path.join(__dirname, 'src', 'migrations'),
      tableName: 'knex_migrations'
    },
    pool: {
      afterCreate: (conn, done) => {
        conn.run('PRAGMA foreign_keys = ON', done);
      }
    }
  }
};
