/**
 * 产能规划系统 - 统一类型定义
 * @description 所有业务实体、API、状态的类型定义
 * @strict TypeScript strict mode
 */

// ============================================
// 基础实体类型
// ============================================

/** 用户角色 */
export type UserRole = 'admin' | 'manager' | 'engineer' | 'user';

/** 用户状态 */
export type UserStatus = 'active' | 'disabled';

/** 用户实体 */
export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  status: UserStatus;
  createdAt: string;
  lastLogin?: string;
}

/** 登录凭证 */
export interface LoginCredentials {
  username: string;
  password: string;
}

/** 登录响应 */
export interface LoginResponse {
  token: string;
  expiresIn: string;
  user: User;
}

// ============================================
// 项目/产能相关类型
// ============================================

/** 生产阶段 */
export type ProductionStage = 
  | 'design' 
  | 'purchase' 
  | 'material' 
  | 'machine' 
  | 'elec' 
  | 'debug' 
  | 'fat'
  | 'packing'
  | 'ship'
  | 'done';

/** 项目状态 */
export type ProjectStatus = 'pending' | 'ongoing' | 'completed' | 'delayed';

/** 基地 */
export type Base = 'huizhou' | 'liyang' | 'ningde' | 'all';

/** 项目实体 */
export interface Project {
  id: string;
  seqNo: number;
  customer: string;
  region: string;
  batch: string;
  efficiency: string;
  processName: string;
  contractNo: string;
  quantity: number;
  poDate: string;
  currentStage: ProductionStage;
  status: ProjectStatus;
  salesperson: string;
  customerRequiredDate: string;
  base: Base;
  
  // 各阶段时间
  designStart?: string;
  designEnd?: string;
  purchaseEnd?: string;
  materialIssueStart?: string;
  materialIssueEnd?: string;
  machineInstallStart?: string;
  machineInstallEnd?: string;
  elecInstallStart?: string;
  elecInstallEnd?: string;
  assemblyEnd?: string;
  debugStart?: string;
  debugEnd?: string;
  fatStart?: string;
  fatEnd?: string;
  packEnd?: string;
  shipReadyDate?: string;
  shipPlanDate?: string;
  
  // 其他
  pmo: string;
  projectName: string;
  weekNumber: string;
  importedAt: string;
}

/** 阶段统计 */
export interface StageStats {
  design: number;
  purchase: number;
  machineOngoing: number;
  machineNew: number;
  machineComplete: number;
  machineLoad: number;
  elecOngoing: number;
  elecNew: number;
  elecComplete: number;
  elecLoad: number;
  debugOngoing: number;
  debugNew: number;
  debugComplete: number;
  debugLoad: number;
  shipped: number;
  total: number;
}

/** 负荷统计 */
export interface LoadStats {
  machine: { ongoing: number; complete: number; total: number };
  elec: { ongoing: number; complete: number; total: number };
  debug: { ongoing: number; complete: number; total: number };
}

// ============================================
// 机型配置类型
// ============================================

/** 机台类型 */
export type MachineCategory = 
  | 'production' 
  | 'testing' 
  | 'packaging' 
  | 'auxiliary';

/** 机台状态 */
export type MachineStatus = 'active' | 'inactive' | 'maintenance';

/** 机型实体 */
export interface MachineType {
  id: string;
  name: string;
  code: string;
  category: MachineCategory;
  capacity: number;
  operators: number;
  status: MachineStatus;
  count: number;
  specs: Record<string, string>;
}

// ============================================
// 人力配置类型
// ============================================

/** 工种 */
export type JobType = 'electrician' | 'fitter' | 'mechanic' | 'engineer';

/** 人力配置实体 */
export interface ManpowerConfig {
  id: string;
  department: string;
  stage: string;
  jobType: JobType;
  headcountPerProject: number;
  currentHeadcount: number;
  base: Base;
  month: string;
}

/** 人力负荷分析 */
export interface ManpowerLoad {
  date: string;
  department: string;
  stage: string;
  jobType: JobType;
  machineCount: number;
  required: number;
  current: number;
  gap: number;
  status: '充足' | '缺口';
}

// ============================================
// 导入/导出相关类型
// ============================================

/** Excel 字段映射 */
export interface FieldMapping {
  sourceField: string;
  targetField: string;
  confidence: number;
  isConfirmed: boolean;
}

/** 导入预览数据 */
export interface ImportPreview {
  totalRows: number;
  headers: string[];
  mappings: FieldMapping[];
  sampleData: Record<string, unknown>[];
  autoConfirmCount: number;
}

/** 导入结果 */
export interface ImportResult {
  success: boolean;
  total: number;
  imported: number;
  failed: number;
  weekNumber: string;
  invalidRecords: Array<{
    row: number;
    data: Record<string, unknown>;
    errors: string[];
  }>;
}

/** 周次版本 */
export interface WeeklyVersion {
  id: string;
  weekNumber: string;
  base: Base;
  projectCount: number;
  importedAt: string;
}

// ============================================
// 视图/看板类型
// ============================================

/** 图表类型 */
export type ChartType = 
  | 'huizhou-mechanical'
  | 'huizhou-electrical'
  | 'huizhou-debug'
  | 'liyang-mechanical'
  | 'liyang-electrical'
  | 'liyang-debug'
  | 'design'
  | 'purchase'
  | 'ship';

/** 图表配置 */
export interface ChartConfig {
  id: ChartType;
  name: string;
  icon: string;
  description: string;
}

/** 看板视图 */
export interface DashboardView {
  id: string;
  viewId: string;
  viewName: string;
  isDefault: boolean;
  layout: Array<{
    chartType: ChartType;
    x: number;
    y: number;
    w: number;
    h: number;
  }>;
  filters: {
    base: Base;
    timeRange: number;
  };
}

// ============================================
// API 响应类型
// ============================================

/** 统一 API 响应 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

/** 分页响应 */
export interface PaginatedResponse<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** 统计查询参数 */
export interface StatsQueryParams {
  base?: Base;
  startDate?: string;
  endDate?: string;
  periodType?: 'week' | 'month' | 'quarter';
}

// ============================================
// 导出相关类型
// ============================================

/** 导出模板类型 */
export type ExportTemplate = 
  | 'capacityTrend'
  | 'weeklyReport'
  | 'manpowerAnalysis'
  | 'departmentStats';

/** 导出选项 */
export interface ExportOptions {
  template: ExportTemplate;
  dateRange?: {
    startDate: string;
    endDate: string;
  };
  filters?: Record<string, unknown>;
  weekNumber?: string;
  department?: string;
}
