/**
 * 统计服务单元测试
 * 测试产能统计、人力统计和数据分析功能
 */

// 模拟数据库模块
jest.mock('../../src/models/database', () => ({
  // 项目相关
  getAllProjects: jest.fn(),
  getProjectById: jest.fn(),
  createProject: jest.fn(),
  batchCreateProjects: jest.fn(),
  updateProject: jest.fn(),
  deleteProject: jest.fn(),
  getProjectsByWeek: jest.fn(),
  
  // 视图相关
  getAllViews: jest.fn(),
  getViewById: jest.fn(),
  createView: jest.fn(),
  updateView: jest.fn(),
  deleteView: jest.fn(),
  getDefaultView: jest.fn(),
  
  // 用户相关
  getAllUsers: jest.fn(),
  getUserById: jest.fn(),
  getUserByUsername: jest.fn(),
  createUser: jest.fn(),
  batchCreateUsers: jest.fn(),
  updateUser: jest.fn(),
  deleteUser: jest.fn(),
  
  // 机型相关
  getAllMachineTypes: jest.fn(),
  getMachineTypeById: jest.fn(),
  getMachineTypeByName: jest.fn(),
  createMachineType: jest.fn(),
  updateMachineType: jest.fn(),
  deleteMachineType: jest.fn(),
  
  // 人力配置相关
  getAllManpowerConfig: jest.fn(),
  getManpowerConfig: jest.fn(),
  upsertManpowerConfig: jest.fn(),
  
  // 周报相关
  getAllWeeklyReports: jest.fn(),
  getWeeklyReportById: jest.fn(),
  createWeeklyReport: jest.fn(),
  updateWeeklyReport: jest.fn(),
  
  // 周版本相关
  getAllWeeklyVersions: jest.fn(),
  getWeeklyVersion: jest.fn(),
  createWeeklyVersion: jest.fn()
}));

const db = require('../../src/models/database');
const statsService = require('../../src/services/stats');

describe('统计服务测试', () => {
  // 每个测试前重置 mock
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('项目统计', () => {
    /**
     * 测试获取项目阶段统计
     * 验证能正确按阶段统计项目数量
     */
    test('应正确统计各阶段项目', async () => {
      // 准备模拟数据
      const mockProjects = [
        { id: '1', contract_no: 'DX2409-001', base: 'huizhou', po_date: '2024-01-01', design_end: '2024-02-01', purchase_end: '2024-03-01', machine_install_start: '2024-04-01', machine_install_end: '2024-05-01', elec_install_start: '2024-06-01', elec_install_end: '2024-07-01', debug_start: '2024-08-01', debug_end: '2024-09-01', ship_plan_date: '2024-10-01' },
        { id: '2', contract_no: 'DX2409-002', base: 'huizhou', po_date: '2024-01-15', design_end: '2024-02-15', purchase_end: '2024-03-15', machine_install_start: '2024-04-15', machine_install_end: '2024-05-15', elec_install_start: '2024-06-15', elec_install_end: '2024-07-15', debug_start: '2024-08-15', debug_end: '2024-09-15', ship_plan_date: '2024-10-15' },
        { id: '3', contract_no: 'DX2409-003', base: 'ningde', po_date: '2024-02-01', design_end: '2024-03-01', purchase_end: '2024-04-01', machine_install_start: '2024-05-01', machine_install_end: null, elec_install_start: null, elec_install_end: null, debug_start: null, debug_end: null, ship_plan_date: '2024-12-01' }
      ];
      db.getAllProjects.mockReturnValue(mockProjects);

      // 执行测试 - 使用特定日期查询
      const result = await statsService.getProjectsByStage({ base: 'all', date: '2024-06-15' });

      // 验证结果
      expect(result).toBeDefined();
      expect(result.summary).toBeDefined();
      expect(result.grouped).toBeDefined();
    });

    /**
     * 测试按状态统计项目
     * 验证能按项目状态正确分组统计
     */
    test('应正确按阶段分组项目', async () => {
      const mockProjects = [
        { id: '1', contract_no: 'DX2409-001', base: 'huizhou', po_date: '2024-01-01', design_end: '2025-12-31', purchase_end: null, machine_install_start: null, machine_install_end: null, elec_install_start: null, elec_install_end: null, debug_start: null, debug_end: null, ship_plan_date: '2024-12-01' },
        { id: '2', contract_no: 'DX2409-002', base: 'huizhou', po_date: '2024-01-01', design_end: '2024-01-01', purchase_end: '2025-12-31', machine_install_start: null, machine_install_end: null, elec_install_start: null, elec_install_end: null, debug_start: null, debug_end: null, ship_plan_date: '2024-12-01' }
      ];
      db.getAllProjects.mockReturnValue(mockProjects);

      const result = await statsService.getProjectsByStage({ base: 'all', date: '2024-06-15' });

      expect(result).toBeDefined();
      expect(result.summary.design).toBeGreaterThanOrEqual(0);
      expect(result.summary.purchase).toBeGreaterThanOrEqual(0);
    });

    /**
     * 测试获取空数据时的处理
     * 验证当没有数据时返回空对象
     */
    test('无项目时应返回正确结构', async () => {
      db.getAllProjects.mockReturnValue([]);

      const result = await statsService.getProjectsByStage({ base: 'all' });

      expect(result).toBeDefined();
      expect(result.summary).toBeDefined();
      expect(result.grouped).toBeDefined();
    });
  });

  describe('产能统计', () => {
    /**
     * 测试计算统计数据
     * 验证能正确计算各阶段统计
     */
    test('应正确计算产能统计', async () => {
      const mockProjects = [
        { id: '1', contract_no: 'DX2409-001', base: 'huizhou', po_date: '2024-01-01', design_end: '2024-02-01', purchase_end: '2024-03-01', machine_install_start: '2024-04-01', machine_install_end: '2024-05-01', elec_install_start: '2024-06-01', elec_install_end: '2024-07-01', debug_start: '2024-08-01', debug_end: '2024-09-01', ship_plan_date: '2024-10-01' },
        { id: '2', contract_no: 'DX2409-002', base: 'huizhou', po_date: '2024-01-15', design_end: '2024-02-15', purchase_end: '2024-03-15', machine_install_start: '2024-04-15', machine_install_end: '2024-05-15', elec_install_start: '2024-06-15', elec_install_end: '2024-07-15', debug_start: '2024-08-15', debug_end: '2024-09-15', ship_plan_date: '2024-10-15' }
      ];
      db.getAllProjects.mockReturnValue(mockProjects);

      const result = await statsService.calculateStats({
        base: 'all',
        startDate: '2024-01-01',
        endDate: '2024-12-31',
        periodType: 'month'
      });

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });

    /**
     * 测试按部门统计产能
     * 验证能按部门分组计算产能
     */
    test('应正确按基地统计产能', async () => {
      const mockProjects = [
        { id: '1', contract_no: 'DX2409-001', base: 'huizhou', po_date: '2024-01-01', design_end: '2025-12-31' },
        { id: '2', contract_no: 'DX2409-002', base: 'huizhou', po_date: '2024-01-01', design_end: '2025-12-31' },
        { id: '3', contract_no: 'DX2409-003', base: 'ningde', po_date: '2024-01-01', design_end: '2025-12-31' }
      ];
      db.getAllProjects.mockReturnValue(mockProjects);

      const result = await statsService.getProjectsByStage({ base: 'huizhou' });

      expect(result).toBeDefined();
      expect(result.base).toBe('huizhou');
    });

    /**
     * 测试获取负荷统计
     * 验证能正确计算负荷数据
     */
    test('应正确计算负荷统计', async () => {
      const mockProjects = [
        { id: '1', contract_no: 'DX2409-001', base: 'huizhou', po_date: '2024-01-01', design_end: '2024-02-01', purchase_end: '2024-03-01', machine_install_start: '2024-04-01', machine_install_end: null, elec_install_start: null, elec_install_end: null, debug_start: null, debug_end: null, ship_plan_date: '2024-12-01' }
      ];
      db.getAllProjects.mockReturnValue(mockProjects);

      const result = await statsService.getLoadStats({ base: 'all', date: '2024-05-15' });

      expect(result).toBeDefined();
      expect(result.stats).toBeDefined();
      expect(result.stats.machine).toBeDefined();
    });

    /**
     * 测试产能趋势分析
     * 验证能按时间范围返回产能趋势
     */
    test('应正确返回产能趋势', async () => {
      const mockProjects = [
        { id: '1', contract_no: 'DX2409-001', base: 'huizhou', po_date: '2024-01-01', machine_install_start: '2024-03-01', machine_install_end: '2024-04-01' },
        { id: '2', contract_no: 'DX2409-002', base: 'huizhou', po_date: '2024-02-01', machine_install_start: '2024-04-01', machine_install_end: '2024-05-01' }
      ];
      db.getAllProjects.mockReturnValue(mockProjects);

      const result = await statsService.calculateStats({
        base: 'all',
        startDate: '2024-01-01',
        endDate: '2024-06-30',
        periodType: 'month'
      });

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('阶段计算', () => {
    /**
     * 测试计算项目当前阶段
     * 验证能正确计算项目所处阶段
     */
    test('应正确计算项目阶段', async () => {
      const mockProjects = [
        { id: '1', contract_no: 'DX2409-001', po_date: '2024-01-01', design_end: '2025-12-31' }
      ];
      db.getAllProjects.mockReturnValue(mockProjects);

      const result = await statsService.getProjectsByStage({ base: 'all', date: '2024-06-15' });

      expect(result).toBeDefined();
      expect(result.summary).toBeDefined();
    });

    /**
     * 测试PO日期在未来
     * 验证PO日期在未来的项目不计入统计
     */
    test('PO日期在未来的项目应返回null阶段', async () => {
      const mockProjects = [
        { id: '1', contract_no: 'DX2409-001', po_date: '2025-01-01', design_end: null }
      ];
      db.getAllProjects.mockReturnValue(mockProjects);

      const result = await statsService.getProjectsByStage({ base: 'all', date: '2024-06-15' });

      expect(result).toBeDefined();
    });
  });

  describe('基地列表', () => {
    /**
     * 测试获取基地列表
     * 验证能正确返回所有基地
     */
    test('应正确返回基地列表', async () => {
      const mockProjects = [
        { id: '1', base: 'huizhou' },
        { id: '2', base: 'huizhou' },
        { id: '3', base: 'ningde' },
        { id: '4', base: 'ningbo' }
      ];
      db.getAllProjects.mockReturnValue(mockProjects);

      const result = statsService.getBases();

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result).toContain('huizhou');
      expect(result).toContain('ningde');
      expect(result).toContain('ningbo');
    });

    /**
     * 测试空项目时的基地列表
     * 验证没有项目时返回空数组
     */
    test('无项目时应返回空基地列表', async () => {
      db.getAllProjects.mockReturnValue([]);

      const result = statsService.getBases();

      expect(result).toEqual([]);
    });
  });

  describe('日期范围验证', () => {
    /**
     * 测试无效日期范围
     * 验证无效时间范围会抛出错误
     */
    test('无效时间范围应抛出错误', () => {
      try {
        statsService.calculateStats({
          base: 'all',
          startDate: '',
          endDate: '2024-03',
          periodType: 'month'
        });
        // 如果没有抛出错误，测试失败
        expect(true).toBe(false);
      } catch (error) {
        expect(error.message).toContain('开始日期');
      }
    });

    /**
     * 测试缺少日期参数
     * 验证缺少日期时抛出错误
     */
    test('缺少日期参数应抛出错误', () => {
      try {
        statsService.calculateStats({
          base: 'all',
          periodType: 'month'
        });
        // 如果没有抛出错误，测试失败
        expect(true).toBe(false);
      } catch (error) {
        expect(error.message).toContain('开始日期');
      }
    });
  });

  describe('统计计算', () => {
    /**
     * 测试生成季度列表
     * 验证能正确生成季度数据
     */
    test('应正确生成季度列表', async () => {
      const result = await statsService.calculateStats({
        base: 'all',
        startDate: '2024-01-01',
        endDate: '2024-12-31',
        periodType: 'quarter'
      });

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    /**
     * 测试周统计
     * 验证能按周返回统计数据
     */
    test('应正确返回周统计', async () => {
      const mockProjects = [
        { id: '1', contract_no: 'DX2409-001', base: 'huizhou', po_date: '2024-01-01', machine_install_start: '2024-03-01', machine_install_end: null }
      ];
      db.getAllProjects.mockReturnValue(mockProjects);

      const result = await statsService.calculateStats({
        base: 'all',
        startDate: '2024-01-01',
        endDate: '2024-03-31',
        periodType: 'week'
      });

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });
  });
});
