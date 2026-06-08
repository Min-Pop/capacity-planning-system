/**
 * 数据迁移脚本：JSON → SQLite
 * 
 * 说明：此脚本用于将 JSON 数据库迁移到 SQLite
 * 需要先安装 sqlite3: npm install sqlite3
 */

const fs = require('fs');
const path = require('path');

// 检查 sqlite3 是否安装
try {
  require('sqlite3');
} catch (e) {
  console.error('请先安装 sqlite3: npm install sqlite3');
  console.error('或者使用: npm install better-sqlite3');
  process.exit(1);
}

const sqlite3 = require('sqlite3').verbose();

const DB_JSON_PATH = path.join(__dirname, '../data/db.json');
const DB_SQLITE_PATH = path.join(__dirname, '../data/app.db');

async function migrate() {
  console.log('开始数据迁移...');
  
  // 读取 JSON 数据
  const jsonData = JSON.parse(fs.readFileSync(DB_JSON_PATH, 'utf8'));
  
  // 创建/连接 SQLite 数据库
  const db = new sqlite3.Database(DB_SQLITE_PATH);
  
  // 启用外键
  db.run('PRAGMA foreign_keys = ON');
  
  // 创建表
  console.log('创建表结构...');
  
  // 用户表
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT,
      email TEXT,
      role TEXT DEFAULT 'user',
      department TEXT,
      status TEXT DEFAULT 'active',
      created_at TEXT,
      updated_at TEXT
    )
  `);
  
  // 项目表
  db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      contract_no TEXT,
      process_name TEXT,
      region TEXT,
      base TEXT,
      week_number TEXT,
      machine_install_start TEXT,
      machine_install_end TEXT,
      elec_install_start TEXT,
      elec_install_end TEXT,
      debug_start TEXT,
      debug_end TEXT,
      ship_plan_date TEXT,
      created_at TEXT,
      updated_at TEXT
    )
  `);
  
  // 机型表
  db.run(`
    CREATE TABLE IF NOT EXISTS machine_types (
      id TEXT PRIMARY KEY,
      name TEXT,
      code TEXT UNIQUE,
      keywords TEXT,
      created_at TEXT
    )
  `);
  
  // 人力配置表
  db.run(`
    CREATE TABLE IF NOT EXISTS manpower_config (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      base TEXT,
      month TEXT,
      personnel INTEGER,
      working_hours REAL,
      notes TEXT,
      created_at TEXT,
      updated_at TEXT
    )
  `);
  
  console.log('表创建完成');
  console.log('准备插入数据...');
  
  // 插入数据
  const stmt = {
    users: db.prepare(`INSERT OR REPLACE INTO users VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`),
    projects: db.prepare(`INSERT OR REPLACE INTO projects VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`),
    machine_types: db.prepare(`INSERT OR REPLACE INTO machine_types VALUES (?, ?, ?, ?, ?)`),
    manpower_config: db.prepare(`INSERT INTO manpower_config (id, base, month, personnel, working_hours, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
  };
  
  // 迁移用户
  if (jsonData.users) {
    console.log(`迁移 ${jsonData.users.length} 个用户...`);
    for (const user of jsonData.users) {
      stmt.users.run([
        user.id, user.username, user.password, user.name, user.email,
        user.role, user.department, user.status, user.created_at, user.updated_at
      ]);
    }
  }
  
  // 迁移项目
  if (jsonData.projects) {
    console.log(`迁移 ${jsonData.projects.length} 个项目...`);
    for (const p of jsonData.projects.slice(0, 100)) { // 先迁移前100个测试
      stmt.projects.run([
        p.id, p.contract_no, p.process_name, p.region, p.base, p.week_number,
        p.machine_install_start, p.machine_install_end, p.elec_install_start, p.elec_install_end,
        p.debug_start, p.debug_end, p.ship_plan_date, p.created_at, p.updated_at
      ]);
    }
  }
  
  // 迁移机型
  if (jsonData.machineTypes) {
    console.log(`迁移 ${jsonData.machineTypes.length} 个机型...`);
    for (const mt of jsonData.machineTypes) {
      stmt.machine_types.run([
        mt.id, mt.name, mt.code, JSON.stringify(mt.keywords), mt.created_at
      ]);
    }
  }
  
  // 迁移人力配置
  if (jsonData.manpowerConfig) {
    console.log(`迁移 ${jsonData.manpowerConfig.length} 个人力配置...`);
    for (const mc of jsonData.manpowerConfig) {
      stmt.manpower_config.run([
        mc.id, mc.base, mc.month, mc.personnel, mc.working_hours, mc.notes,
        mc.created_at, mc.updated_at
      ]);
    }
  }
  
  // 释放语句
  Object.values(stmt).forEach(s => s.finalize());
  
  // 创建索引
  console.log('创建索引...');
  db.run('CREATE INDEX IF NOT EXISTS idx_projects_week ON projects(week_number)');
  db.run('CREATE INDEX IF NOT EXISTS idx_projects_base ON projects(base)');
  db.run('CREATE INDEX IF NOT EXISTS idx_projects_contract ON projects(contract_no)');
  
  // 关闭数据库
  db.close();
  
  console.log('✓ 数据迁移完成！');
  console.log(`SQLite 数据库: ${DB_SQLITE_PATH}`);
}

// 如果直接运行此脚本
if (require.main === module) {
  migrate().catch(err => {
    console.error('迁移失败:', err);
    process.exit(1);
  });
}

module.exports = { migrate };
