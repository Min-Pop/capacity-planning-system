/**
 * 数据库操作模块
 * 使用JSON文件存储数据
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const DB_PATH = path.join(__dirname, '..', '..', 'data', 'db.json');

// 内存缓存
let cache = null;

/**
 * 初始化数据库文件
 */
/**
 * 安全写入文件（绕过Node.js fs被系统拦截的问题）
 * @param {string} filePath - 文件路径
 * @param {string} data - 写入内容
 */
function safeWriteFileSync(filePath, data) {
  try {
    // 先尝试直接写入（适用于小数据量）
    fs.writeFileSync(filePath, data, 'utf8');
    return;
  } catch (directError) {
    // 直接写入失败，尝试使用 PowerShell（处理特殊字符）
    console.log('直接写入失败，尝试 PowerShell...');
  }
  
  try {
    const base64 = Buffer.from(data, 'utf8').toString('base64');
    // 如果数据太大，分段写入
    if (base64.length > 100000) {
      // 大数据量使用临时文件方式
      const tempPath = filePath + '.tmp';
      fs.writeFileSync(tempPath, data, 'utf8');
      fs.renameSync(tempPath, filePath);
      return;
    }
    
    const psPath = filePath.replace(/'/g, "''");
    const psScript = `$utf8NoBom = New-Object System.Text.UTF8Encoding $false; [IO.File]::WriteAllText('${psPath}', [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${base64}')), $utf8NoBom)`;
    const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psScript], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
    if (result.status !== 0) {
      throw new Error(result.stderr || 'PowerShell write failed');
    }
  } catch (psError) {
    // PowerShell 也失败，使用临时文件方式
    console.log('PowerShell 写入失败，使用临时文件方式...');
    const tempPath = filePath + '.tmp';
    fs.writeFileSync(tempPath, data, 'utf8');
    fs.renameSync(tempPath, filePath);
  }
}

function initDatabase() {
  const dataDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  if (!fs.existsSync(DB_PATH)) {
    const initialData = {
      projects: [],
      weeklyVersions: [],
      views: [],
      users: [
        {
          id: 'admin-001',
          username: 'admin-001',
          password: '$2b$10$l2SfB4QN2DwYX/nkte8DkeA5e8/Cv0xS4k50phv6FUFx66xiPUqD.',
          name: '系统管理员',
          email: 'admin@company.com',
          role: 'admin',
          department: 'IT部',
          status: 'active',
          created_at: new Date().toISOString()
        },
        {
          id: 'admin-002',
          username: 'admin',
          password: '$2b$10$l2SfB4QN2DwYX/nkte8DkeA5e8/Cv0xS4k50phv6FUFx66xiPUqD.',
          name: '系统管理员2',
          email: 'admin2@company.com',
          role: 'admin',
          department: 'IT部',
          status: 'active',
          created_at: new Date().toISOString()
        },
        {
          id: 'manager-001',
          username: 'manager',
          password: '$2b$10$l2SfB4QN2DwYX/nkte8DkeA5e8/Cv0xS4k50phv6FUFx66xiPUqD.',
          name: '部门经理',
          email: 'manager@company.com',
          role: 'manager',
          department: '生产部',
          status: 'active',
          created_at: new Date().toISOString()
        },
        {
          id: 'user-001',
          username: 'user',
          password: '$2b$10$l2SfB4QN2DwYX/nkte8DkeA5e8/Cv0xS4k50phv6FUFx66xiPUqD.',
          name: '普通用户',
          email: 'user@company.com',
          role: 'user',
          department: '工程部',
          status: 'active',
          created_at: new Date().toISOString()
        }
      ],
      machineTypes: [],
      manpowerConfig: [],
      stageConfig: [],  // 阶段配置（各阶段人力系数）
      weeklyReports: [],
      spaceConfig: [
        {
          id: 'space-hz8',
          base: '惠州8仓',
          spacePerUnit: 180,
          year: 2026,
          monthlyCapacity: [9300, 9300, 9300, 9300, 9300, 9300, 9300, 9300, 9300, 9300, 9300, 9300]
        },
        {
          id: 'space-hz11',
          base: '惠州11仓',
          spacePerUnit: 180,
          year: 2026,
          monthlyCapacity: [8000, 8000, 8000, 8000, 8000, 8000, 8000, 8000, 8000, 8000, 8000, 8000]
        },
        {
          id: 'space-hz12',
          base: '惠州12仓',
          spacePerUnit: 180,
          year: 2026,
          monthlyCapacity: [32400, 32400, 32400, 32400, 32400, 32400, 32400, 32400, 32400, 32400, 32400, 32400]
        },
        {
          id: 'space-liyang',
          base: '溧阳',
          spacePerUnit: 150,
          year: 2026,
          monthlyCapacity: [18100, 18100, 18100, 18100, 18100, 18100, 18100, 18100, 18100, 18100, 18100, 18100]
        }
      ]
    };
    safeWriteFileSync(DB_PATH, JSON.stringify(initialData, null, 2));
    console.log('✓ 默认用户已创建');
  }
}

/**
 * 读取数据库
 * @returns {Object} 数据库对象
 */
function readDB() {
  if (cache) return cache;
  
  try {
    initDatabase();
    const data = fs.readFileSync(DB_PATH, 'utf8').replace(/^\uFEFF/, '');
    cache = JSON.parse(data);
    return cache;
  } catch (error) {
    console.error('读取数据库失败:', error);
    return {
      projects: [],
      weeklyVersions: [],
      views: [],
      users: [],
      machineTypes: [],
      manpowerConfig: [],
      weeklyReports: [],
      spaceConfig: []
    };
  }
}

/**
 * 写入数据库
 * @param {Object} data - 数据对象
 */
function writeDB(data) {
  try {
    safeWriteFileSync(DB_PATH, JSON.stringify(data, null, 2));
    cache = data;
  } catch (error) {
    console.error('写入数据库失败:', error);
    throw error;
  }
}

/**
 * 生成UUID
 * @returns {string} UUID字符串
 */
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// ============ 项目操作 ============

/**
 * 获取所有项目
 * @returns {Array} 项目数组
 */
function getAllProjects() {
  const db = readDB();
  return db.projects || [];
}

/**
 * 根据ID获取项目
 * @param {string} id - 项目ID
 * @returns {Object|null}
 */
function getProjectById(id) {
  const db = readDB();
  return db.projects.find(p => p.id === id) || null;
}

/**
 * 创建项目
 * @param {Object} project - 项目数据
 * @returns {Object} 创建的项目
 */
function createProject(project) {
  const db = readDB();
  const newProject = {
    id: generateUUID(),
    ...project,
    imported_at: new Date().toISOString()
  };
  db.projects.push(newProject);
  writeDB(db);
  return newProject;
}

/**
 * 批量创建项目
 * @param {Array} projects - 项目数组
 * @returns {Array} 创建的项目数组
 */
function batchCreateProjects(projects) {
  const db = readDB();
  const now = new Date().toISOString();
  const newProjects = projects.map(p => ({
    id: generateUUID(),
    ...p,
    imported_at: now
  }));
  db.projects.push(...newProjects);
  writeDB(db);
  return newProjects;
}

/**
 * 更新项目
 * @param {string} id - 项目ID
 * @param {Object} updates - 更新数据
 * @returns {Object|null}
 */
function updateProject(id, updates) {
  const db = readDB();
  const index = db.projects.findIndex(p => p.id === id);
  if (index === -1) return null;
  
  db.projects[index] = { ...db.projects[index], ...updates };
  writeDB(db);
  return db.projects[index];
}

/**
 * 删除项目
 * @param {string} id - 项目ID
 * @returns {boolean}
 */
function deleteProject(id) {
  const db = readDB();
  const initialLength = db.projects.length;
  db.projects = db.projects.filter(p => p.id !== id);
  writeDB(db);
  return db.projects.length < initialLength;
}

/**
 * 按周次查询项目
 * @param {string} weekNumber - 周次
 * @returns {Array}
 */
function getProjectsByWeek(weekNumber) {
  const db = readDB();
  return db.projects.filter(p => p.week_number === weekNumber);
}

/**
 * 按周次删除项目
 * @param {string} weekNumber - 周次
 * @returns {number} 删除的项目数量
 */
function deleteProjectsByWeek(weekNumber) {
  const db = readDB();
  const initialCount = db.projects.length;
  db.projects = db.projects.filter(p => p.week_number !== weekNumber);
  writeDB(db);
  return initialCount - db.projects.length;
}

function replaceWeekSnapshot(weekNumber, projects, version = {}) {
  const db = readDB();
  const now = new Date().toISOString();
  const previousCount = db.projects.filter(p => p.week_number === weekNumber).length;
  const newProjects = projects.map(project => ({
    ...project,
    id: generateUUID(),
    week_number: weekNumber,
    data_version: 1,
    imported_at: now
  }));

  db.projects = db.projects
    .filter(project => project.week_number !== weekNumber)
    .concat(newProjects);

  const versionIndex = db.weeklyVersions.findIndex(v => v.week_number === weekNumber);
  const versionRecord = {
    ...(versionIndex >= 0 ? db.weeklyVersions[versionIndex] : { id: generateUUID(), created_at: now }),
    ...version,
    week_number: weekNumber,
    project_count: newProjects.length,
    imported_at: now
  };

  if (versionIndex >= 0) {
    db.weeklyVersions[versionIndex] = versionRecord;
  } else {
    db.weeklyVersions.push(versionRecord);
  }

  writeDB(db);
  return { previousCount, projects: newProjects, version: versionRecord };
}

/**
 * 获取最新周次
 * @returns {string|null}
 */
function getLatestWeekNumber() {
  const db = readDB();
  const versions = db.weeklyVersions || [];
  const weeks = versions.map(v => v.week_number)
    .concat((db.projects || []).map(p => p.week_number))
    .filter(Boolean);
  if (weeks.length === 0) return null;
  const sorted = [...new Set(weeks)].sort((a, b) => b.localeCompare(a));
  return sorted[0];
}

/**
 * 清理项目历史数据
 * 策略：
 *   1. 最新周次的项目全部保留（包括未下单/无合同号）
 *   2. 历史周次只保留有有效合同号（含 DX）的项目，按去重key保留每组最新一条
 *   3. 历史周次的未下单项目（无 DX）全部剔除
 * @returns {number} 删除的项目数量
 */
function cleanupProjectHistory() {
  // 周报对比依赖完整周快照。当前业务视图在查询时收敛，不再删除历史记录。
  return 0;
}

/**
 * 获取看板项目数据
 * @param {string} targetWeekNumber - 目标周次，传 'latest' 或不传则返回默认合并数据
 * @returns {Array}
 */
function getProjectsForDashboard(targetWeekNumber) {
  const { buildCurrentProjectSet } = require('../utils/projectIdentity');
  const { calculateStage } = require('../utils/stageUtils');
  const allProjects = getAllProjects();
  const latestWeek = getLatestWeekNumber();

  if (!latestWeek) {
    return allProjects;
  }

  const weekToUse = targetWeekNumber === 'latest' || !targetWeekNumber
    ? latestWeek
    : targetWeekNumber;

  // 该周次的项目（活跃项目）
  const weekProjects = allProjects.filter(p => p.week_number === weekToUse);

  // 如果用户选了特定周次（非 latest），只返回该周次
  if (targetWeekNumber && targetWeekNumber !== 'latest') {
    return weekProjects;
  }

  const currentSet = buildCurrentProjectSet(allProjects, latestWeek);

  const enrich = (project, lifecycleStatus, sourceWeekNumber) => {
    const enriched = {
      ...project,
      imported_current_stage: project.current_stage,
      lifecycle_status: lifecycleStatus,
      source_week_number: sourceWeekNumber
    };
    enriched.current_stage = calculateStage(enriched);
    return enriched;
  };
  const current = currentSet.active.map(project => enrich(project, 'active', latestWeek));
  const shipped = currentSet.shipped
    .map(project => enrich(project, 'shipped', project.week_number));

  return [...current, ...shipped];
}

function buildProjectSetAtWeek(projects, targetWeek) {
  if (!targetWeek) {
    return { active: [], shipped: [] };
  }

  const { buildCurrentProjectSet } = require('../utils/projectIdentity');
  const scopedProjects = projects.filter(project =>
    (project.week_number || '').localeCompare(targetWeek) <= 0
  );

  return buildCurrentProjectSet(scopedProjects, targetWeek);
}

function enrichProjectSet(projectSet, targetWeek) {
  const { calculateStage } = require('../utils/stageUtils');
  const enrich = (project, lifecycleStatus, sourceWeekNumber) => {
    const enriched = {
      ...project,
      imported_current_stage: project.current_stage,
      lifecycle_status: lifecycleStatus,
      source_week_number: sourceWeekNumber
    };
    enriched.current_stage = calculateStage(enriched);
    return enriched;
  };

  return [
    ...projectSet.active.map(project => enrich(project, 'active', targetWeek)),
    ...projectSet.shipped.map(project => enrich(project, 'shipped', project.week_number))
  ];
}

function getProjectsForPlanning(targetWeekNumber = 'latest') {
  const targetWeek = !targetWeekNumber || targetWeekNumber === 'latest'
    ? getLatestWeekNumber()
    : targetWeekNumber;

  if (!targetWeek) {
    return [];
  }

  return enrichProjectSet(
    buildProjectSetAtWeek(getAllProjects(), targetWeek),
    targetWeek
  );
}

function getProjectsSnapshot(weekNumber) {
  return getProjectsByWeek(weekNumber);
}

/**
 * 清空所有项目
 * @returns {number} 删除的项目数量
 */
function clearAllProjects() {
  const db = readDB();
  const count = db.projects.length;
  db.projects = [];
  writeDB(db);
  return count;
}

// ============ 视图操作 ============

/**
 * 获取所有视图
 * @returns {Array}
 */
function getAllViews() {
  const db = readDB();
  return db.views || [];
}

/**
 * 根据ID获取视图
 * @param {string} id - 视图ID
 * @returns {Object|null}
 */
function getViewById(id) {
  const db = readDB();
  return db.views.find(v => v.id === id) || null;
}

/**
 * 创建视图
 * @param {Object} view - 视图数据
 * @returns {Object}
 */
function createView(view) {
  const db = readDB();
  const newView = {
    id: generateUUID(),
    ...view,
    created_at: new Date().toISOString()
  };
  db.views.push(newView);
  writeDB(db);
  return newView;
}

/**
 * 更新视图
 * @param {string} id - 视图ID
 * @param {Object} updates - 更新数据
 * @returns {Object|null}
 */
function updateView(id, updates) {
  const db = readDB();
  const index = db.views.findIndex(v => v.id === id);
  if (index === -1) return null;
  
  db.views[index] = { ...db.views[index], ...updates, updated_at: new Date().toISOString() };
  writeDB(db);
  return db.views[index];
}

/**
 * 删除视图
 * @param {string} id - 视图ID
 * @returns {boolean}
 */
function deleteView(id) {
  const db = readDB();
  const initialLength = db.views.length;
  db.views = db.views.filter(v => v.id !== id);
  writeDB(db);
  return db.views.length < initialLength;
}

/**
 * 获取默认视图
 * @returns {Object|null}
 */
function getDefaultView() {
  const db = readDB();
  return db.views.find(v => v.is_default) || db.views[0] || null;
}

// ============ 用户操作 ============

/**
 * 获取所有用户
 * @returns {Array}
 */
function getAllUsers() {
  const db = readDB();
  return db.users || [];
}

/**
 * 根据ID获取用户
 * @param {string} id - 用户ID
 * @returns {Object|null}
 */
function getUserById(id) {
  const db = readDB();
  return db.users.find(u => u.id === id) || null;
}

/**
 * 根据用户名获取用户
 * @param {string} username - 用户名
 * @returns {Object|null}
 */
function getUserByUsername(username) {
  const db = readDB();
  return db.users.find(u => u.username === username) || null;
}

/**
 * 创建用户
 * @param {Object} user - 用户数据
 * @returns {Object}
 */
function createUser(user) {
  const db = readDB();
  const newUser = {
    id: generateUUID(),
    ...user,
    created_at: new Date().toISOString()
  };
  db.users.push(newUser);
  writeDB(db);
  return newUser;
}

/**
 * 批量创建用户
 * @param {Array} users - 用户数组
 * @returns {Array}
 */
function batchCreateUsers(users) {
  const db = readDB();
  const now = new Date().toISOString();
  const newUsers = users.map(u => ({
    id: generateUUID(),
    ...u,
    created_at: now
  }));
  db.users.push(...newUsers);
  writeDB(db);
  return newUsers;
}

/**
 * 更新用户
 * @param {string} id - 用户ID
 * @param {Object} updates - 更新数据
 * @returns {Object|null}
 */
function updateUser(id, updates) {
  const db = readDB();
  const index = db.users.findIndex(u => u.id === id);
  if (index === -1) return null;
  
  db.users[index] = { ...db.users[index], ...updates };
  writeDB(db);
  return db.users[index];
}

/**
 * 删除用户
 * @param {string} id - 用户ID
 * @returns {boolean}
 */
function deleteUser(id) {
  const db = readDB();
  const initialLength = db.users.length;
  db.users = db.users.filter(u => u.id !== id);
  writeDB(db);
  return db.users.length < initialLength;
}

// ============ 机型操作 ============

/**
 * 获取所有机型
 * @returns {Array}
 */
function getAllMachineTypes() {
  const db = readDB();
  return db.machineTypes || [];
}

/**
 * 根据ID获取机型
 * @param {string} id - 机型ID
 * @returns {Object|null}
 */
function getMachineTypeById(id) {
  const db = readDB();
  return db.machineTypes.find(m => m.id === id) || null;
}

/**
 * 根据名称获取机型
 * @param {string} name - 机型名称
 * @returns {Object|null}
 */
function getMachineTypeByName(name) {
  const db = readDB();
  return db.machineTypes.find(m => m.name === name) || null;
}

/**
 * 创建机型
 * @param {Object} machineType - 机型数据
 * @returns {Object}
 */
function createMachineType(machineType) {
  const db = readDB();
  const newMachineType = {
    id: generateUUID(),
    ...machineType,
    created_at: new Date().toISOString()
  };
  db.machineTypes.push(newMachineType);
  writeDB(db);
  return newMachineType;
}

/**
 * 更新机型
 * @param {string} id - 机型ID
 * @param {Object} updates - 更新数据
 * @returns {Object|null}
 */
function updateMachineType(id, updates) {
  const db = readDB();
  const index = db.machineTypes.findIndex(m => m.id === id);
  if (index === -1) return null;
  
  db.machineTypes[index] = { ...db.machineTypes[index], ...updates };
  writeDB(db);
  return db.machineTypes[index];
}

/**
 * 删除机型
 * @param {string} id - 机型ID
 * @returns {boolean}
 */
function deleteMachineType(id) {
  const db = readDB();
  const initialLength = db.machineTypes.length;
  db.machineTypes = db.machineTypes.filter(m => m.id !== id);
  writeDB(db);
  return db.machineTypes.length < initialLength;
}

// ============ 人力配置操作 ============

/**
 * 获取所有人力配置
 * @returns {Array}
 */
function getAllManpowerConfig() {
  const db = readDB();
  return db.manpowerConfig || [];
}

/**
 * 根据基地和月份获取人力配置
 * @param {string} base - 基地
 * @param {string} month - 月份 (YYYY-MM)
 * @returns {Object|null}
 */
function getManpowerConfig(base, month) {
  const db = readDB();
  return db.manpowerConfig.find(m => m.base === base && m.month === month) || null;
}

/**
 * 创建或更新人力配置
 * @param {Object} config - 配置数据
 * @returns {Object}
 */
function upsertManpowerConfig(config) {
  const db = readDB();
  const existing = db.manpowerConfig.find(m => m.base === config.base && m.month === config.month);
  
  if (existing) {
    Object.assign(existing, config, { updated_at: new Date().toISOString() });
  } else {
    db.manpowerConfig.push({
      id: generateUUID(),
      ...config,
      created_at: new Date().toISOString()
    });
  }
  
  writeDB(db);
  return existing || db.manpowerConfig[db.manpowerConfig.length - 1];
}

// ============ 周报操作 ============

/**
 * 获取所有周报
 * @returns {Array}
 */
function getAllWeeklyReports() {
  const db = readDB();
  return db.weeklyReports || [];
}

/**
 * 根据ID获取周报
 * @param {string} id - 周报ID
 * @returns {Object|null}
 */
function getWeeklyReportById(id) {
  const db = readDB();
  return db.weeklyReports.find(r => r.id === id) || null;
}

/**
 * 创建周报
 * @param {Object} report - 周报数据
 * @returns {Object}
 */
function createWeeklyReport(report) {
  const db = readDB();
  const newReport = {
    id: generateUUID(),
    ...report,
    created_at: new Date().toISOString()
  };
  db.weeklyReports.push(newReport);
  writeDB(db);
  return newReport;
}

/**
 * 更新周报
 * @param {string} id - 周报ID
 * @param {Object} updates - 更新数据
 * @returns {Object|null}
 */
function updateWeeklyReport(id, updates) {
  const db = readDB();
  const index = db.weeklyReports.findIndex(r => r.id === id);
  if (index === -1) return null;
  
  db.weeklyReports[index] = { ...db.weeklyReports[index], ...updates };
  writeDB(db);
  return db.weeklyReports[index];
}

// ============ 周版本操作 ============

/**
 * 获取所有周版本
 * @returns {Array}
 */
function getAllWeeklyVersions() {
  const db = readDB();
  return db.weeklyVersions || [];
}

/**
 * 根据周次获取版本
 * @param {string} weekNumber - 周次
 * @returns {Object|null}
 */
function getWeeklyVersion(weekNumber) {
  const db = readDB();
  return db.weeklyVersions.find(v => v.week_number === weekNumber) || null;
}

/**
 * 创建周版本
 * @param {Object} version - 版本数据
 * @returns {Object}
 */
function createWeeklyVersion(version) {
  const db = readDB();
  const newVersion = {
    id: generateUUID(),
    ...version,
    created_at: new Date().toISOString()
  };
  db.weeklyVersions.push(newVersion);
  writeDB(db);
  return newVersion;
}


// ============ 图表配置 ============

function getAllChartConfigs() {
  const db = readDB();
  return db.chartConfigs || [];
}

function getChartConfigById(id) {
  const db = readDB();
  return (db.chartConfigs || []).find(c => c.id === id);
}

function saveChartConfig(config) {
  const db = readDB();
  if (!db.chartConfigs) {
    db.chartConfigs = [];
  }
  
  const existingIndex = db.chartConfigs.findIndex(c => c.id === config.id);
  if (existingIndex >= 0) {
    db.chartConfigs[existingIndex] = { ...config, updatedAt: new Date().toISOString() };
  } else {
    db.chartConfigs.push({
      ...config,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  }
  
  writeDB(db);
  return config;
}

function deleteChartConfig(id) {
  const db = readDB();
  if (!db.chartConfigs) return false;
  
  const index = db.chartConfigs.findIndex(c => c.id === id);
  if (index >= 0) {
    db.chartConfigs.splice(index, 1);
    writeDB(db);
    return true;
  }
  return false;
}


// ============ 机型系数配置 ============

function getAllMachineCoefficients() {
  const db = readDB();
  return db.machineCoefficients || [];
}

function getMachineCoefficientById(id) {
  const db = readDB();
  return (db.machineCoefficients || []).find(c => c.id === id);
}

function getMachineCoefficientByType(machineType) {
  const db = readDB();
  return (db.machineCoefficients || []).find(c => c.machineType === machineType || c.machineTypeCode === machineType);
}

function saveMachineCoefficient(config) {
  const db = readDB();
  if (!db.machineCoefficients) {
    db.machineCoefficients = [];
  }
  
  const existingIndex = db.machineCoefficients.findIndex(c => c.id === config.id);
  if (existingIndex >= 0) {
    db.machineCoefficients[existingIndex] = { ...config, updatedAt: new Date().toISOString() };
  } else {
    db.machineCoefficients.push({
      ...config,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  }
  
  writeDB(db);
  return config;
}

function deleteMachineCoefficient(id) {
  const db = readDB();
  if (!db.machineCoefficients) return false;
  
  const index = db.machineCoefficients.findIndex(c => c.id === id);
  if (index >= 0) {
    db.machineCoefficients.splice(index, 1);
    writeDB(db);
    return true;
  }
  return false;
}

// ============ 厂房空间配置操作 ============

function getAllSpaceConfig() {
  const db = readDB();
  return db.spaceConfig || [];
}

function getSpaceConfigByBase(base, year) {
  const db = readDB();
  const configs = db.spaceConfig || [];
  return configs.find(c => c.base === base && c.year === year) || null;
}

function upsertSpaceConfig(config) {
  const db = readDB();
  if (!db.spaceConfig) db.spaceConfig = [];
  
  const existingIndex = db.spaceConfig.findIndex(
    c => c.base === config.base && c.year === config.year
  );
  
  if (existingIndex >= 0) {
    db.spaceConfig[existingIndex] = {
      ...db.spaceConfig[existingIndex],
      ...config,
      updatedAt: new Date().toISOString()
    };
  } else {
    db.spaceConfig.push({
      id: generateUUID(),
      ...config,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  }
  
  writeDB(db);
  return config;
}

module.exports = {
  // 初始化
  initDatabase,
  readDB,
  writeDB,
  
  // 项目
  getAllProjects,
  getProjectById,
  createProject,
  batchCreateProjects,
  updateProject,
  deleteProject,
  getProjectsByWeek,
  deleteProjectsByWeek,
  replaceWeekSnapshot,
  clearAllProjects,
  getLatestWeekNumber,
  cleanupProjectHistory,
  getProjectsForDashboard,
  buildProjectSetAtWeek,
  getProjectsForPlanning,
  getProjectsSnapshot,
  
  // 视图
  getAllViews,
  getViewById,
  createView,
  updateView,
  deleteView,
  getDefaultView,
  
  // 用户
  getAllUsers,
  getUserById,
  getUserByUsername,
  createUser,
  batchCreateUsers,
  updateUser,
  deleteUser,
  
  // 机型
  getAllMachineTypes,
  getMachineTypeById,
  getMachineTypeByName,
  createMachineType,
  updateMachineType,
  deleteMachineType,
  
  // 人力配置
  getAllManpowerConfig,
  getManpowerConfig,
  upsertManpowerConfig,
  
  // 周报
  getAllWeeklyReports,
  getWeeklyReportById,
  createWeeklyReport,
  updateWeeklyReport,
  
  // 周版本
  getAllWeeklyVersions,
  getWeeklyVersion,
  createWeeklyVersion,
  
  // 厂房空间配置
  getAllSpaceConfig,
  getSpaceConfigByBase,
  upsertSpaceConfig
};
