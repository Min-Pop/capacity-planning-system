/**
 * SQLite 数据库操作模块 (Knex.js)
 * 
 * 这是新的数据库模块，使用 SQLite 替代 JSON 文件
 * 兼容原有接口，便于平滑迁移
 */

const knex = require('knex');
const knexConfig = require('../../knexfile');

const environment = process.env.NODE_ENV || 'development';
const db = knex(knexConfig[environment]);

// ==================== 项目操作 ====================

/**
 * 获取所有项目
 */
async function getAllProjects(filters = {}) {
  let query = db('projects');
  
  if (filters.weekNumber) {
    query = query.where('week_number', filters.weekNumber);
  }
  if (filters.base && filters.base !== 'all') {
    query = query.where('base', filters.base);
  }
  if (filters.region) {
    query = query.where('region', filters.region);
  }
  if (filters.machineTypeId) {
    query = query.where('machine_type_id', filters.machineTypeId);
  }
  
  return await query.orderBy('created_at', 'desc');
}

/**
 * 根据ID获取项目
 */
async function getProjectById(id) {
  return await db('projects').where('project_id', id).first();
}

/**
 * 根据合同号获取项目
 */
async function getProjectByContractNo(contractNo) {
  return await db('projects').where('contract_no', contractNo).first();
}

/**
 * 创建项目
 */
async function createProject(project) {
  const projectId = project.id || generateUUID();
  const now = new Date().toISOString();
  
  const [id] = await db('projects').insert({
    project_id: projectId,
    contract_no: project.contract_no,
    region: project.region,
    process_name: project.process_name,
    customer: project.customer,
    batch: project.batch,
    efficiency: project.efficiency,
    base: project.base,
    pmo: project.pmo,
    project_name: project.project_name,
    quantity: project.quantity || 1,
    po_date: project.po_date,
    design_start: project.design_start,
    design_end: project.design_end,
    purchase_end: project.purchase_end,
    material_issue_start: project.material_issue_start,
    material_issue_end: project.material_issue_end,
    machine_install_start: project.machine_install_start,
    machine_install_end: project.machine_install_end,
    elec_install_start: project.elec_install_start,
    elec_install_end: project.elec_install_end,
    assembly_end: project.assembly_end,
    debug_end: project.debug_end,
    fat_start: project.fat_start,
    fat_end: project.fat_end,
    pack_end: project.pack_end,
    ship_ready_date: project.ship_ready_date,
    ship_plan_date: project.ship_plan_date,
    customer_required_date: project.customer_required_date,
    current_stage: project.current_stage,
    status: project.status,
    salesperson: project.salesperson,
    week_number: project.week_number,
    data_version: project.data_version || 1,
    imported_at: project.imported_at || now,
    created_at: now,
    updated_at: now
  });
  
  return await getProjectById(projectId);
}

/**
 * 批量创建项目
 */
async function batchCreateProjects(projects) {
  const now = new Date().toISOString();
  
  const data = projects.map(p => ({
    project_id: p.id || generateUUID(),
    contract_no: p.contract_no,
    region: p.region,
    process_name: p.process_name,
    customer: p.customer,
    batch: p.batch,
    efficiency: p.efficiency,
    base: p.base,
    pmo: p.pmo,
    project_name: p.project_name,
    quantity: p.quantity || 1,
    po_date: p.po_date,
    design_start: p.design_start,
    design_end: p.design_end,
    purchase_end: p.purchase_end,
    material_issue_start: p.material_issue_start,
    material_issue_end: p.material_issue_end,
    machine_install_start: p.machine_install_start,
    machine_install_end: p.machine_install_end,
    elec_install_start: p.elec_install_start,
    elec_install_end: p.elec_install_end,
    assembly_end: p.assembly_end,
    debug_end: p.debug_end,
    fat_start: p.fat_start,
    fat_end: p.fat_end,
    pack_end: p.pack_end,
    ship_ready_date: p.ship_ready_date,
    ship_plan_date: p.ship_plan_date,
    customer_required_date: p.customer_required_date,
    current_stage: p.current_stage,
    status: p.status,
    salesperson: p.salesperson,
    week_number: p.week_number,
    data_version: p.data_version || 1,
    imported_at: p.imported_at || now,
    created_at: now,
    updated_at: now
  }));
  
  await db('projects').insert(data);
  return data.length;
}

/**
 * 更新项目
 */
async function updateProject(id, updates) {
  await db('projects')
    .where('project_id', id)
    .update({
      ...updates,
      updated_at: new Date().toISOString()
    });
  
  return await getProjectById(id);
}

/**
 * 删除项目
 */
async function deleteProject(id) {
  const count = await db('projects').where('project_id', id).del();
  return count > 0;
}

/**
 * 按周次查询项目
 */
async function getProjectsByWeek(weekNumber) {
  return await db('projects')
    .where('week_number', weekNumber)
    .orderBy('created_at', 'desc');
}

// ==================== 视图操作 ====================

async function getAllViews() {
  return await db('views').orderBy('created_at', 'desc');
}

async function getViewById(id) {
  return await db('views').where('view_id', id).first();
}

async function createView(view) {
  const viewId = view.id || generateUUID();
  const now = new Date().toISOString();
  
  await db('views').insert({
    view_id: viewId,
    name: view.name,
    description: view.description,
    layout: JSON.stringify(view.layout || {}),
    charts: JSON.stringify(view.charts || []),
    filters: JSON.stringify(view.filters || {}),
    is_default: view.is_default || false,
    view_type: view.view_type || 'mixed',
    created_at: now,
    updated_at: now
  });
  
  return await getViewById(viewId);
}

async function updateView(id, updates) {
  const data = {
    ...updates,
    updated_at: new Date().toISOString()
  };
  
  if (updates.layout) data.layout = JSON.stringify(updates.layout);
  if (updates.charts) data.charts = JSON.stringify(updates.charts);
  if (updates.filters) data.filters = JSON.stringify(updates.filters);
  
  await db('views').where('view_id', id).update(data);
  return await getViewById(id);
}

async function deleteView(id) {
  const count = await db('views').where('view_id', id).del();
  return count > 0;
}

async function getDefaultView() {
  return await db('views').where('is_default', true).first();
}

// ==================== 用户操作 ====================

async function getAllUsers() {
  return await db('users').orderBy('created_at', 'desc');
}

async function getUserById(id) {
  return await db('users').where('user_id', id).first();
}

async function getUserByUsername(username) {
  return await db('users').where('username', username).first();
}

async function createUser(user) {
  const userId = user.id || generateUUID();
  const now = new Date().toISOString();
  
  await db('users').insert({
    user_id: userId,
    username: user.username,
    password: user.password,
    name: user.name,
    email: user.email,
    role: user.role || 'user',
    department: user.department,
    status: user.status || 'active',
    created_at: now,
    updated_at: now
  });
  
  return await getUserById(userId);
}

async function batchCreateUsers(users) {
  const now = new Date().toISOString();
  
  const data = users.map(u => ({
    user_id: u.id || generateUUID(),
    username: u.username,
    password: u.password,
    name: u.name,
    email: u.email,
    role: u.role || 'user',
    department: u.department,
    status: u.status || 'active',
    created_at: now,
    updated_at: now
  }));
  
  await db('users').insert(data);
  return data.length;
}

async function updateUser(id, updates) {
  await db('users')
    .where('user_id', id)
    .update({
      ...updates,
      updated_at: new Date().toISOString()
    });
  
  return await getUserById(id);
}

async function deleteUser(id) {
  const count = await db('users').where('user_id', id).del();
  return count > 0;
}

// ==================== 机型操作 ====================

async function getAllMachineTypes() {
  return await db('machine_types').orderBy('created_at', 'desc');
}

async function getMachineTypeById(id) {
  return await db('machine_types').where('type_id', id).first();
}

async function getMachineTypeByName(name) {
  return await db('machine_types').where('name', name).first();
}

async function createMachineType(machineType) {
  const typeId = machineType.id || generateUUID();
  const now = new Date().toISOString();
  
  await db('machine_types').insert({
    type_id: typeId,
    name: machineType.name || machineType.type_name,
    keywords: JSON.stringify(machineType.keywords || []),
    description: machineType.description,
    created_at: now,
    updated_at: now
  });
  
  return await getMachineTypeById(typeId);
}

async function updateMachineType(id, updates) {
  const data = {
    ...updates,
    updated_at: new Date().toISOString()
  };
  
  if (updates.keywords) data.keywords = JSON.stringify(updates.keywords);
  
  await db('machine_types').where('type_id', id).update(data);
  return await getMachineTypeById(id);
}

async function deleteMachineType(id) {
  const count = await db('machine_types').where('type_id', id).del();
  return count > 0;
}

// ==================== 人力配置操作 ====================

async function getAllManpowerConfig() {
  return await db('manpower_config').orderBy('created_at', 'desc');
}

async function getManpowerConfig(base, month, stageCode) {
  return await db('manpower_config')
    .where({ base, month, stage_code: stageCode })
    .first();
}

async function upsertManpowerConfig(config) {
  const existing = await db('manpower_config')
    .where({
      base: config.base,
      month: config.month,
      stage_code: config.stage_code
    })
    .first();
  
  if (existing) {
    await db('manpower_config')
      .where({ id: existing.id })
      .update({
        ...config,
        updated_at: new Date().toISOString()
      });
    return await db('manpower_config').where({ id: existing.id }).first();
  } else {
    const [id] = await db('manpower_config').insert({
      config_id: config.id || generateUUID(),
      base: config.base,
      month: config.month,
      stage_code: config.stage_code,
      stage_name: config.stage_name,
      manpower_per_machine: config.manpower_per_machine,
      current_manpower: config.current_manpower,
      notes: config.notes,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
    return await db('manpower_config').where({ id }).first();
  }
}

// ==================== 周报操作 ====================

async function getAllWeeklyReports() {
  return await db('weekly_reports').orderBy('generated_at', 'desc');
}

async function getWeeklyReportById(id) {
  return await db('weekly_reports').where('report_id', id).first();
}

async function getWeeklyReportByWeek(weekNumber) {
  return await db('weekly_reports').where('week_number', weekNumber).first();
}

async function createWeeklyReport(report) {
  const reportId = report.id || generateUUID();
  const now = new Date().toISOString();
  
  await db('weekly_reports').insert({
    report_id: reportId,
    week_number: report.week_number,
    title: report.title,
    content: JSON.stringify(report.content || {}),
    changes: JSON.stringify(report.changes || {}),
    summary: report.summary,
    generated_by: report.generated_by,
    generated_at: now
  });
  
  return await getWeeklyReportById(reportId);
}

// ==================== 周版本操作 ====================

async function getAllWeeklyVersions() {
  return await db('weekly_versions').orderBy('imported_at', 'desc');
}

async function getWeeklyVersion(weekNumber) {
  return await db('weekly_versions')
    .where('week_number', weekNumber)
    .orderBy('data_version', 'desc')
    .first();
}

async function createWeeklyVersion(version) {
  const versionId = version.id || generateUUID();
  
  await db('weekly_versions').insert({
    version_id: versionId,
    week_number: version.week_number,
    data_version: version.data_version || 1,
    project_count: version.project_count || 0,
    imported_by: version.imported_by,
    notes: version.notes,
    imported_at: version.imported_at || new Date().toISOString()
  });
  
  return await db('weekly_versions').where('version_id', versionId).first();
}

// ==================== 工具函数 ====================

/**
 * 生成UUID
 */
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * 初始化数据库
 */
async function initDatabase() {
  // 运行迁移
  await db.migrate.latest();
  console.log('✓ 数据库初始化完成');
}

// ==================== 导出 ====================

module.exports = {
  // Knex 实例（用于复杂查询）
  knex: db,
  
  // 初始化
  initDatabase,
  
  // 项目
  getAllProjects,
  getProjectById,
  getProjectByContractNo,
  createProject,
  batchCreateProjects,
  updateProject,
  deleteProject,
  getProjectsByWeek,
  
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
  getWeeklyReportByWeek,
  createWeeklyReport,
  
  // 周版本
  getAllWeeklyVersions,
  getWeeklyVersion,
  createWeeklyVersion,
  
  // 工具
  generateUUID
};
