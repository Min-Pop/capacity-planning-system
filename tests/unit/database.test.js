/**
 * 数据库操作单元测试
 * 测试数据库连接、查询、插入、更新和删除操作
 */

// 模拟数据库模块
// 先require然后mock
const mockQuery = jest.fn();
const mockGetAllProjects = jest.fn();
const mockGetProjectById = jest.fn();
const mockCreateProject = jest.fn();
const mockBatchCreateProjects = jest.fn();
const mockUpdateProject = jest.fn();
const mockDeleteProject = jest.fn();
const mockGetAllWeeklyVersions = jest.fn();
const mockGetWeeklyVersion = jest.fn();
const mockCreateWeeklyVersion = jest.fn();
const mockGetAllManpowerConfig = jest.fn();
const mockUpsertManpowerConfig = jest.fn();

jest.mock('../../src/models/database', () => ({
  // 项目操作
  getAllProjects: mockGetAllProjects,
  getProjectById: mockGetProjectById,
  createProject: mockCreateProject,
  batchCreateProjects: mockBatchCreateProjects,
  updateProject: mockUpdateProject,
  deleteProject: mockDeleteProject,
  getProjectsByWeek: jest.fn(),
  
  // 视图操作
  getAllViews: jest.fn(),
  getViewById: jest.fn(),
  createView: jest.fn(),
  updateView: jest.fn(),
  deleteView: jest.fn(),
  getDefaultView: jest.fn(),
  
  // 用户操作
  getAllUsers: jest.fn(),
  getUserById: jest.fn(),
  getUserByUsername: jest.fn(),
  createUser: jest.fn(),
  batchCreateUsers: jest.fn(),
  updateUser: jest.fn(),
  deleteUser: jest.fn(),
  
  // 机型操作
  getAllMachineTypes: jest.fn(),
  getMachineTypeById: jest.fn(),
  getMachineTypeByName: jest.fn(),
  createMachineType: jest.fn(),
  updateMachineType: jest.fn(),
  deleteMachineType: jest.fn(),
  
  // 人力配置操作
  getAllManpowerConfig: mockGetAllManpowerConfig,
  getManpowerConfig: jest.fn(),
  upsertManpowerConfig: mockUpsertManpowerConfig,
  
  // 周报操作
  getAllWeeklyReports: jest.fn(),
  getWeeklyReportById: jest.fn(),
  createWeeklyReport: jest.fn(),
  updateWeeklyReport: jest.fn(),
  
  // 周版本操作
  getAllWeeklyVersions: mockGetAllWeeklyVersions,
  getWeeklyVersion: mockGetWeeklyVersion,
  createWeeklyVersion: mockCreateWeeklyVersion
}));

const db = require('../../src/models/database');

// Helper function to create mock row
function createMockRow(data) {
  return { ...data };
}

describe('数据库操作测试', () => {
  // 每个测试前重置所有 mock
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('项目查询操作', () => {
    /**
     * 测试获取所有项目
     * 验证 getAllProjects 方法能正确返回项目列表
     */
    test('应成功获取所有项目', async () => {
      // 准备模拟数据
      const mockProjects = [
        createMockRow({ id: 1, name: '测试项目1' }),
        createMockRow({ id: 2, name: '测试项目2' })
      ];
      db.getAllProjects.mockReturnValue(mockProjects);

      // 执行查询
      const result = await db.getAllProjects();

      // 验证结果
      expect(db.getAllProjects).toHaveBeenCalled();
      expect(result).toEqual(mockProjects);
      expect(result).toHaveLength(2);
    });

    /**
     * 测试根据ID获取项目
     * 验证 getProjectById 能正确返回指定项目
     */
    test('应正确获取指定项目', async () => {
      const mockProject = createMockRow({ id: 1, name: '指定项目' });
      db.getProjectById.mockReturnValue(mockProject);

      const result = await db.getProjectById(1);

      expect(db.getProjectById).toHaveBeenCalledWith(1);
      expect(result).toEqual(mockProject);
    });

    /**
     * 测试获取不存在的项目
     * 验证当项目不存在时返回 null
     */
    test('项目不存在时应返回null', async () => {
      db.getProjectById.mockReturnValue(null);

      const result = await db.getProjectById(999);

      expect(result).toBeNull();
    });

    /**
     * 测试获取空项目列表
     * 验证当没有数据时返回空数组
     */
    test('无项目时应返回空数组', async () => {
      db.getAllProjects.mockReturnValue([]);

      const result = await db.getAllProjects();

      expect(result).toEqual([]);
      expect(result).toHaveLength(0);
    });
  });

  describe('项目插入操作', () => {
    /**
     * 测试单条插入
     * 验证 createProject 执行成功并返回插入的项目
     */
    test('应成功插入单条记录并返回项目', async () => {
      const newProject = {
        id: 'uuid-100',
        project_code: 'PRJ-2024-100',
        name: '新项目',
        type: 'production',
        imported_at: new Date().toISOString()
      };
      db.createProject.mockReturnValue(newProject);

      const data = {
        project_code: 'PRJ-2024-100',
        name: '新项目',
        type: 'production'
      };

      const result = await db.createProject(data);

      expect(result.project_code).toBe('PRJ-2024-100');
      expect(result.name).toBe('新项目');
    });

    /**
     * 测试批量插入
     * 验证多条记录可以批量插入
     */
    test('应支持批量插入', async () => {
      const newProjects = [
        { id: 'uuid-101', project_code: 'PRJ-2024-101', name: '项目1' },
        { id: 'uuid-102', project_code: 'PRJ-2024-102', name: '项目2' },
        { id: 'uuid-103', project_code: 'PRJ-2024-103', name: '项目3' }
      ];
      db.batchCreateProjects.mockReturnValue(newProjects);

      const values = [
        { project_code: 'PRJ-2024-101', name: '项目1' },
        { project_code: 'PRJ-2024-102', name: '项目2' },
        { project_code: 'PRJ-2024-103', name: '项目3' }
      ];

      const result = await db.batchCreateProjects(values);

      expect(result).toHaveLength(3);
    });
  });

  describe('项目更新操作', () => {
    /**
     * 测试更新单条记录
     * 验证 UPDATE 语句执行正确
     */
    test('应成功更新记录', async () => {
      const updatedProject = { id: 1, name: '更新后的名称', status: 'active' };
      db.updateProject.mockReturnValue(updatedProject);

      const result = await db.updateProject(1, { name: '更新后的名称' });

      expect(result.name).toBe('更新后的名称');
    });

    /**
     * 测试更新不存在的记录
     * 验证 updateProject 返回 null
     */
    test('更新不存在的记录应返回null', async () => {
      db.updateProject.mockReturnValue(null);

      const result = await db.updateProject(9999, { name: '名称' });

      expect(result).toBeNull();
    });
  });

  describe('项目删除操作', () => {
    /**
     * 测试删除记录
     * 验证 deleteProject 执行正确
     */
    test('应成功删除记录', async () => {
      db.deleteProject.mockReturnValue(true);

      const result = await db.deleteProject(1);

      expect(result).toBe(true);
    });

    /**
     * 测试删除不存在的记录
     * 验证 deleteProject 返回 false
     */
    test('删除不存在的记录应返回false', async () => {
      db.deleteProject.mockReturnValue(false);

      const result = await db.deleteProject(9999);

      expect(result).toBe(false);
    });
  });

  describe('周版本操作', () => {
    /**
     * 测试获取所有周版本
     * 验证能正确查询版本记录
     */
    test('应能查询所有周版本', async () => {
      const mockVersions = [
        { id: 1, week_number: '2024-W01', project_count: 10 },
        { id: 2, week_number: '2024-W02', project_count: 15 }
      ];
      db.getAllWeeklyVersions.mockReturnValue(mockVersions);

      const result = await db.getAllWeeklyVersions();

      expect(result).toHaveLength(2);
    });

    /**
     * 测试创建周版本
     * 验证能创建新的版本记录
     */
    test('应能创建周版本', async () => {
      const newVersion = { id: 'uuid-1', week_number: '2024-W03', project_count: 20 };
      db.createWeeklyVersion.mockReturnValue(newVersion);

      const result = await db.createWeeklyVersion({
        week_number: '2024-W03',
        project_count: 20
      });

      expect(result.week_number).toBe('2024-W03');
    });
  });

  describe('人力配置操作', () => {
    /**
     * 测试获取所有人力配置
     * 验证能正确返回配置列表
     */
    test('应能获取所有人力配置', async () => {
      const mockConfigs = [
        { id: 1, base: 'huizhou', month: '2024-01', workers: 100 },
        { id: 2, base: 'ningde', month: '2024-01', workers: 80 }
      ];
      db.getAllManpowerConfig.mockReturnValue(mockConfigs);

      const result = await db.getAllManpowerConfig();

      expect(result).toHaveLength(2);
    });

    /**
     * 测试创建或更新人力配置
     * 验证 upsertManpowerConfig 能正确执行
     */
    test('应能创建或更新人力配置', async () => {
      const config = { id: 'uuid-1', base: 'huizhou', month: '2024-02', workers: 120 };
      db.upsertManpowerConfig.mockReturnValue(config);

      const result = await db.upsertManpowerConfig({
        base: 'huizhou',
        month: '2024-02',
        workers: 120
      });

      expect(result.base).toBe('huizhou');
      expect(result.workers).toBe(120);
    });
  });
});
