---
name: sqlite-migration-flow
description: Step-by-step guide for migrating from JSON file storage to SQLite database. Use when planning or executing the database migration for the capacity planning system.
---

# SQLite Migration Flow

## Overview

This flow guides the migration from JSON file storage (`data/db.json`) to SQLite database (`data/app.db`).

```mermaid
flowchart TD
    A[Backup JSON Data] --> B[Install Dependencies]
    B --> C[Initialize Knex.js]
    C --> D[Create Migrations]
    D --> E[Write Migration Scripts]
    E --> F[Create Data Import Script]
    F --> G[Test Migration]
    G --> H{Success?}
    H -->|No| I[Fix Issues]
    I --> G
    H -->|Yes| J[Update Application Code]
    J --> K[Performance Test]
    K --> L[Deploy to Production]
```

## Phase 1: Preparation

### 1.1 Backup Current Data

```bash
# Create backup with timestamp
$backupName = "db_backup_$(Get-Date -Format 'yyyyMMdd_HHmmss').json"
Copy-Item "data\db.json" "backups\$backupName"
Write-Host "Backup created: backups\$backupName"
```

### 1.2 Analyze Current Schema

Document current JSON structure:

```javascript
// Current entities from db.json
const entities = {
  projects: [
    { id, contract_no, region, process_name, ... }
  ],
  weeklyVersions: [
    { id, week_number, data_version, ... }
  ],
  views: [
    { id, name, layout, ... }
  ],
  users: [
    { id, username, role, ... }
  ],
  machineTypes: [
    { id, name, keywords, ... }
  ],
  manpowerConfig: [
    { id, base, month, ... }
  ],
  weeklyReports: [
    { id, week_number, content, ... }
  ]
};
```

### 1.3 Design SQLite Schema

```sql
-- projects table
CREATE TABLE projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_no TEXT UNIQUE NOT NULL,
  region TEXT,
  process_name TEXT,
  machine_type_id INTEGER,
  base TEXT,
  po_date DATE,
  design_start DATE,
  design_end DATE,
  purchase_end DATE,
  material_issue_start DATE,
  material_issue_end DATE,
  machine_install_start DATE,
  machine_install_end DATE,
  elec_install_start DATE,
  elec_install_end DATE,
  assembly_end DATE,
  debug_end DATE,
  fat_start DATE,
  fat_end DATE,
  pack_end DATE,
  ship_ready_date DATE,
  ship_plan_date DATE,
  week_number TEXT,
  data_version INTEGER DEFAULT 1,
  imported_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for common queries
CREATE INDEX idx_projects_week ON projects(week_number);
CREATE INDEX idx_projects_base ON projects(base);
CREATE INDEX idx_projects_contract ON projects(contract_no);
```

## Phase 2: Setup

### 2.1 Install Dependencies

```bash
npm install better-sqlite3 knex
npm install --save-dev knex
```

### 2.2 Initialize Knex

```bash
npx knex init
```

### 2.3 Configure Knex

```javascript
// knexfile.js
module.exports = {
  development: {
    client: 'better-sqlite3',
    connection: {
      filename: './data/app.db'
    },
    useNullAsDefault: true,
    migrations: {
      directory: './src/migrations'
    },
    seeds: {
      directory: './src/seeds'
    }
  },
  production: {
    client: 'better-sqlite3',
    connection: {
      filename: './data/app.db'
    },
    useNullAsDefault: true,
    migrations: {
      directory: './src/migrations'
    }
  }
};
```

## Phase 3: Create Migrations

### 3.1 Generate Migration Files

```bash
npx knex migrate:make create_projects_table
npx knex migrate:make create_weekly_versions_table
npx knex migrate:make create_views_table
npx knex migrate:make create_users_table
npx knex migrate:make create_machine_types_table
npx knex migrate:make create_manpower_config_table
npx knex migrate:make create_weekly_reports_table
```

### 3.2 Write Migration Scripts

Example migration:

```javascript
// src/migrations/001_create_projects_table.js
exports.up = function(knex) {
  return knex.schema.createTable('projects', table => {
    table.increments('id').primary();
    table.string('contract_no').unique().notNullable();
    table.string('region');
    table.string('process_name');
    table.integer('machine_type_id').references('id').inTable('machine_types');
    table.string('base');
    table.date('po_date');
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
    table.date('ship_plan_date');
    table.string('week_number');
    table.integer('data_version').defaultTo(1);
    table.timestamp('imported_at').defaultTo(knex.fn.now());
    table.timestamps(true, true);
    
    // Indexes
    table.index('week_number');
    table.index('base');
    table.index('contract_no');
    table.index('machine_type_id');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('projects');
};
```

### 3.3 Run Migrations

```bash
npx knex migrate:latest
```

## Phase 4: Data Migration

### 4.1 Create Import Script

```javascript
// scripts/migrate-json-to-sqlite.js
const fs = require('fs');
const path = require('path');
const knex = require('../src/models/database');

async function migrate() {
  console.log('Starting migration...');
  
  // Read JSON data
  const jsonPath = path.join(__dirname, '..', 'data', 'db.json');
  const jsonData = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  
  // Migrate in order (respect foreign keys)
  
  // 1. Users (no dependencies)
  if (jsonData.users?.length) {
    console.log(`Migrating ${jsonData.users.length} users...`);
    await knex('users').insert(jsonData.users.map(u => ({
      id: u.id,
      username: u.username,
      password: u.password,
      name: u.name,
      email: u.email,
      role: u.role,
      department: u.department,
      status: u.status || 'active',
      created_at: u.created_at || new Date().toISOString()
    })));
  }
  
  // 2. Machine Types
  if (jsonData.machineTypes?.length) {
    console.log(`Migrating ${jsonData.machineTypes.length} machine types...`);
    await knex('machine_types').insert(jsonData.machineTypes);
  }
  
  // 3. Projects
  if (jsonData.projects?.length) {
    console.log(`Migrating ${jsonData.projects.length} projects...`);
    const batchSize = 100;
    for (let i = 0; i < jsonData.projects.length; i += batchSize) {
      const batch = jsonData.projects.slice(i, i + batchSize);
      await knex('projects').insert(batch);
      console.log(`  Migrated ${Math.min(i + batchSize, jsonData.projects.length)}/${jsonData.projects.length}`);
    }
  }
  
  // 4. Other entities...
  
  console.log('Migration complete!');
}

migrate()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
```

### 4.2 Run Data Migration

```bash
node scripts/migrate-json-to-sqlite.js
```

## Phase 5: Update Application

### 5.1 Update Database Module

```javascript
// src/models/database.js
const knex = require('knex');
const knexConfig = require('../../knexfile');

const environment = process.env.NODE_ENV || 'development';
const db = knex(knexConfig[environment]);

// CRUD Operations
const Database = {
  // Projects
  async getAllProjects(filters = {}) {
    let query = db('projects');
    if (filters.weekNumber) {
      query = query.where('week_number', filters.weekNumber);
    }
    if (filters.base) {
      query = query.where('base', filters.base);
    }
    return await query.orderBy('created_at', 'desc');
  },
  
  async getProjectById(id) {
    return await db('projects').where('id', id).first();
  },
  
  async createProject(project) {
    const [id] = await db('projects').insert(project);
    return await this.getProjectById(id);
  },
  
  async updateProject(id, updates) {
    await db('projects').where('id', id).update({
      ...updates,
      updated_at: new Date().toISOString()
    });
    return await this.getProjectById(id);
  },
  
  async deleteProject(id) {
    return await db('projects').where('id', id).del();
  },
  
  async batchCreateProjects(projects) {
    return await db('projects').insert(projects);
  }
  
  // ... other entity operations
};

module.exports = Database;
```

### 5.2 Update Services

Replace JSON-based operations with SQLite queries:

```javascript
// src/services/stats/index.js
const db = require('../../models/database');

async function getPhaseStats(weekNumber) {
  const projects = await db.getAllProjects({ weekNumber });
  
  // Calculate stats using SQL or in-memory
  const stats = {
    machine: projects.filter(p => p.current_stage === 'machine').length,
    elec: projects.filter(p => p.current_stage === 'elec').length,
    debug: projects.filter(p => p.current_stage === 'debug').length
  };
  
  return stats;
}

// Or use raw SQL for complex aggregations
async function getStatsByWeek() {
  return await db.raw(`
    SELECT 
      week_number,
      COUNT(*) as total,
      SUM(CASE WHEN current_stage = 'machine' THEN 1 ELSE 0 END) as machine_count
    FROM projects
    GROUP BY week_number
    ORDER BY week_number DESC
  `);
}
```

## Phase 6: Testing

### 6.1 Migration Tests

```javascript
// tests/integration/migration.test.js
const fs = require('fs');
const knex = require('../../src/models/database');

describe('Database Migration', () => {
  beforeAll(async () => {
    await knex.migrate.latest();
  });
  
  test('should have all required tables', async () => {
    const tables = await knex.raw("SELECT name FROM sqlite_master WHERE type='table'");
    const tableNames = tables.map(t => t.name);
    
    expect(tableNames).toContain('projects');
    expect(tableNames).toContain('users');
    expect(tableNames).toContain('machine_types');
  });
  
  test('should migrate all projects from JSON', async () => {
    const jsonData = JSON.parse(fs.readFileSync('./data/db.json'));
    const dbCount = await knex('projects').count('* as count').first();
    
    expect(dbCount.count).toBe(jsonData.projects.length);
  });
  
  test('should preserve data integrity', async () => {
    const project = await knex('projects').first();
    expect(project.contract_no).toBeDefined();
    expect(project.created_at).toBeDefined();
  });
});
```

### 6.2 Performance Tests

```javascript
// tests/performance/query.test.js
describe('Query Performance', () => {
  test('should query projects by week in < 100ms', async () => {
    const start = Date.now();
    await knex('projects').where('week_number', '2024-W10');
    const duration = Date.now() - start;
    
    expect(duration).toBeLessThan(100);
  });
});
```

## Phase 7: Rollback Plan

If migration fails:

```bash
# Rollback migrations
npx knex migrate:rollback --all

# Restore from backup
Copy-Item "backups\db_backup_xxx.json" "data\db.json"

# Revert code changes
git checkout -- src/models/database.js
```

## Migration Checklist

```markdown
- [ ] Backup created and verified
- [ ] Dependencies installed
- [ ] Schema designed and reviewed
- [ ] All migrations created
- [ ] Data import script tested
- [ ] Application code updated
- [ ] All tests passing
- [ ] Performance validated
- [ ] Rollback plan tested
- [ ] Documentation updated
```

---

**Note**: Test migration thoroughly on staging before production. Keep backups at every step.
