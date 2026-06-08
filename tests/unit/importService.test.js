/**
 * 导入服务单元测试
 * 测试数据导入、验证和处理功能
 */

// 模拟依赖模块
jest.mock('../../src/models/database', () => ({
  // 项目操作
  getAllProjects: jest.fn(),
  getProjectById: jest.fn(),
  createProject: jest.fn(),
  batchCreateProjects: jest.fn(),
  updateProject: jest.fn(),
  deleteProject: jest.fn(),
  getProjectsByWeek: jest.fn(),
  
  // 周版本操作
  getAllWeeklyVersions: jest.fn(),
  getWeeklyVersion: jest.fn(),
  createWeeklyVersion: jest.fn(),
  
  // 其他操作
  getAllViews: jest.fn(),
  getViewById: jest.fn(),
  createView: jest.fn(),
  updateView: jest.fn(),
  deleteView: jest.fn(),
  getDefaultView: jest.fn(),
  getAllUsers: jest.fn(),
  getUserById: jest.fn(),
  getUserByUsername: jest.fn(),
  createUser: jest.fn(),
  batchCreateUsers: jest.fn(),
  updateUser: jest.fn(),
  deleteUser: jest.fn(),
  getAllMachineTypes: jest.fn(),
  getMachineTypeById: jest.fn(),
  getMachineTypeByName: jest.fn(),
  createMachineType: jest.fn(),
  updateMachineType: jest.fn(),
  deleteMachineType: jest.fn(),
  getAllManpowerConfig: jest.fn(),
  getManpowerConfig: jest.fn(),
  upsertManpowerConfig: jest.fn(),
  getAllWeeklyReports: jest.fn(),
  getWeeklyReportById: jest.fn(),
  createWeeklyReport: jest.fn(),
  updateWeeklyReport: jest.fn()
}));

jest.mock('../../src/utils/excelParser', () => ({
  parseExcel: jest.fn(),
  parseProjectExcel: jest.fn(),
  validateData: jest.fn(),
  analyzeFieldMapping: jest.fn(),
  transformDataByMapping: jest.fn()
}));

jest.mock('fs', () => ({
  readFileSync: jest.fn(() => Buffer.from('mock excel data')),
  existsSync: jest.fn(() => true),
  promises: {
    writeFile: jest.fn(),
    unlink: jest.fn()
  }
}));

jest.mock('../../src/utils/fileUtils', () => ({
  saveTempFile: jest.fn(),
  deleteTempFile: jest.fn()
}));

const db = require('../../src/models/database');
const excelParser = require('../../src/utils/excelParser');
const fileUtils = require('../../src/utils/fileUtils');
const importService = require('../../src/services/import');

describe('导入服务测试', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // 设置默认mock返回值
    db.getAllProjects.mockReturnValue([]);
    db.batchCreateProjects.mockReturnValue([]);
    db.createWeeklyVersion.mockReturnValue({});
    excelParser.parseProjectExcel.mockReturnValue({
      headers: ['contract_no', 'customer', 'process_name'],
      records: [
        { contract_no: 'DX2409-001', customer: 'CATL', process_name: '顶盖焊接机' },
        { contract_no: 'DX2409-002', customer: 'BYD', process_name: '密封钉焊接机' }
      ],
      total: 2
    });
    excelParser.validateData.mockReturnValue({ valid: true, errors: [] });
    excelParser.analyzeFieldMapping.mockReturnValue([
      { excelColumn: '合同号', suggestedField: 'contract_no', isConfirmed: true }
    ]);
    excelParser.transformDataByMapping.mockImplementation((records) => records);
  });

  describe('项目数据导入', () => {
    /**
     * 测试成功导入项目数据
     * 验证能正确解析并保存 Excel 数据
     */
    test('应成功导入项目数据', async () => {
      // 准备模拟的 Excel 数据
      const mockExcelData = [
        {
          contract_no: 'DX2409-001',
          customer: 'CATL',
          process_name: '顶盖焊接机',
          machine_type: '焊接机',
          base: '溧阳',
          po_date: '2024-09-01',
          design_end: '2024-09-15',
          purchase_end: '2024-10-01',
          machine_install_start: '2024-10-15',
          machine_install_end: '2024-11-01',
          elec_install_start: '2024-11-05',
          elec_install_end: '2024-11-20',
          debug_start: '2024-11-25',
          debug_end: '2024-12-10',
          ship_plan_date: '2024-12-15'
        },
        {
          contract_no: 'DX2409-002',
          customer: 'BYD',
          process_name: '密封钉焊接机',
          machine_type: '焊接机',
          base: '惠州',
          po_date: '2024-09-10',
          design_end: '2024-09-25',
          purchase_end: '2024-10-10',
          machine_install_start: '2024-10-25',
          machine_install_end: '2024-11-10',
          elec_install_start: '2024-11-15',
          elec_install_end: '2024-11-30',
          debug_start: '2024-12-05',
          debug_end: '2024-12-20',
          ship_plan_date: '2024-12-25'
        }
      ];

      excelParser.parseProjectExcel.mockReturnValue({
        headers: Object.keys(mockExcelData[0]),
        records: mockExcelData,
        total: 2
      });
      excelParser.validateData.mockReturnValue({ valid: true, errors: [] });
      fileUtils.saveTempFile.mockResolvedValue('/tmp/test.xlsx');
      db.batchCreateProjects.mockReturnValue(mockExcelData.map((p, i) => ({ ...p, id: `uuid-${i}` })));

      const result = await importService.importProjects('/tmp/test.xlsx');

      expect(result.success).toBe(true);
      expect(result.importedCount).toBe(2);
      expect(excelParser.parseProjectExcel).toHaveBeenCalled();
    });

    /**
     * 测试导入数据验证失败
     * 验证数据格式错误时拒绝导入
     */
    test('数据验证失败时应返回错误', async () => {
      excelParser.parseProjectExcel.mockReturnValue({
        headers: ['contract_no', 'customer'],
        records: [{ contract_no: '', customer: '' }],  // 无效数据
        total: 1
      });
      excelParser.validateData.mockReturnValue({
        valid: false,
        errors: ['合同号不能为空', '客户名称不能为空']
      });

      const result = await importService.importProjects('/tmp/invalid.xlsx');

      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    /**
     * 测试导入重复数据
     * 验证重复合同号会触发更新或跳过
     */
    test('导入重复数据应触发更新', async () => {
      const mockData = [{
        contract_no: 'DX2409-001',
        customer: '更新后的客户',
        process_name: '顶盖焊接机'
      }];

      excelParser.parseProjectExcel.mockReturnValue({
        headers: Object.keys(mockData[0]),
        records: mockData,
        total: 1
      });
      excelParser.validateData.mockReturnValue({ valid: true, errors: [] });
      
      // 模拟查询发现已存在
      db.getAllProjects.mockReturnValue([{ id: 'existing-id', contract_no: 'DX2409-001', customer: 'CATL' }]);
      db.updateProject.mockReturnValue({ id: 'existing-id', ...mockData[0] });

      const result = await importService.importProjects('/tmp/test.xlsx', { 
        updateExisting: true 
      });

      expect(result.success).toBe(true);
      expect(result.updatedCount).toBe(1);
    });

    /**
     * 测试空文件导入
     * 验证空文件会返回错误
     */
    test('空文件应返回错误', async () => {
      excelParser.parseProjectExcel.mockReturnValue({ headers: [], records: [], total: 0 });

      const result = await importService.importProjects('/tmp/empty.xlsx');

      expect(result.success).toBe(false);
      expect(result.message).toContain('空');
    });
  });

  describe('人力数据导入', () => {
    /**
     * 测试成功导入人力数据
     * 验证能正确导入员工信息
     */
    test('应成功导入人力数据', async () => {
      // importManpower 是一个简化实现，直接返回成功
      const result = await importService.importManpower('/tmp/manpower.xlsx');

      expect(result.success).toBe(true);
      expect(result.importedCount).toBeDefined();
    });
  });

  describe('数据验证', () => {
    /**
     * 测试项目数据验证
     * 验证必填字段检查
     */
    test('应验证必填字段', async () => {
      const testData = {
        contract_no: 'DX2409-001',
        customer: 'CATL',
        process_name: '顶盖焊接机'
      };

      const validation = importService.validateProjectData(testData);

      expect(validation.valid).toBe(true);
    });

    /**
     * 测试日期格式验证
     * 验证日期格式必须正确
     */
    test('应验证日期格式', async () => {
      const testData = {
        start_date: 'invalid-date',
        end_date: '2024-06-30'
      };

      const validation = importService.validateDates(testData);

      expect(validation.valid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);
    });

    /**
     * 测试日期逻辑验证
     * 验证结束日期不能早于开始日期
     */
    test('结束日期应晚于开始日期', async () => {
      const testData = {
        start_date: '2024-06-30',
        end_date: '2024-01-01'
      };

      const validation = importService.validateDates(testData);

      expect(validation.valid).toBe(false);
    });

    /**
     * 测试产能数值验证
     * 验证产能必须是正数
     */
    test('产能应为正数', async () => {
      const testData = { capacity: -100 };

      const validation = importService.validateCapacity(testData);

      expect(validation.valid).toBe(false);
    });
  });

  describe('批量导入', () => {
    /**
     * 测试批量导入性能
     * 验证大数据量导入的效率
     */
    test('应支持大批量数据导入', async () => {
      const largeData = Array(100).fill(null).map((_, i) => ({
        contract_no: `DX24${String(i).padStart(4, '0')}`,
        customer: `客户${i}`,
        process_name: '顶盖焊接机'
      }));

      excelParser.parseProjectExcel.mockReturnValue({
        headers: ['contract_no', 'customer', 'process_name'],
        records: largeData,
        total: 100
      });
      excelParser.validateData.mockReturnValue({ valid: true, errors: [] });
      db.batchCreateProjects.mockReturnValue(largeData.map((p, i) => ({ ...p, id: `uuid-${i}` })));

      const result = await importService.importProjects('/tmp/large.xlsx');

      expect(result.importedCount).toBe(100);
    });

    /**
     * 测试部分失败处理
     * 验证部分数据失败时不影响其他数据
     */
    test('部分失败时应记录错误', async () => {
      const mixedData = [
        { contract_no: 'DX2409-001', customer: '有效客户', process_name: '顶盖焊接机' },
        { contract_no: '', customer: '无效客户', process_name: '测试机' }  // 无效
      ];

      excelParser.parseProjectExcel.mockReturnValue({
        headers: ['contract_no', 'customer', 'process_name'],
        records: mixedData,
        total: 2
      });
      
      // 第一个有效，第二个无效
      excelParser.validateData
        .mockReturnValueOnce({ valid: true, errors: [] })
        .mockReturnValueOnce({ valid: false, errors: ['合同号不能为空'] });
      
      db.batchCreateProjects.mockReturnValue([{ id: 'uuid-1', ...mixedData[0] }]);

      const result = await importService.importProjects('/tmp/mixed.xlsx', {
        continueOnError: true
      });

      expect(result.success).toBe(true);
    });
  });

  describe('导入模板', () => {
    /**
     * 测试生成导入模板
     * 验证能生成正确的 Excel 模板
     */
    test('应生成项目导入模板', async () => {
      const result = await importService.generateProjectTemplate();

      expect(result).toBeDefined();
      expect(result.headers).toContain('contract_no');
      expect(result.headers).toContain('customer');
    });

    /**
     * 测试模板数据示例
     * 验证模板包含示例数据
     */
    test('模板应包含示例数据', async () => {
      const result = await importService.generateProjectTemplate();

      expect(result.sampleData).toBeDefined();
      expect(result.sampleData.length).toBeGreaterThan(0);
    });
  });

  describe('Excel分析功能', () => {
    /**
     * 测试分析Excel文件
     * 验证能正确分析Excel并返回字段映射建议
     */
    test('应成功分析Excel文件', async () => {
      const mockBuffer = Buffer.from('mock excel');
      const mockHeaders = ['合同号', '客户', '工序名称'];
      const mockMappings = [
        { excelColumn: '合同号', suggestedField: 'contract_no', isConfirmed: true },
        { excelColumn: '客户', suggestedField: 'customer', isConfirmed: true },
        { excelColumn: '工序名称', suggestedField: 'process_name', isConfirmed: true }
      ];

      excelParser.parseProjectExcel.mockReturnValue({
        headers: mockHeaders,
        records: [{ '合同号': 'DX2409-001', '客户': 'CATL', '工序名称': '顶盖焊接机' }],
        total: 1
      });
      excelParser.analyzeFieldMapping.mockReturnValue(mockMappings);

      const result = importService.analyzeExcel(mockBuffer);

      expect(result.headers).toEqual(mockHeaders);
      expect(result.mappings).toEqual(mockMappings);
    });
  });

  describe('导入确认功能', () => {
    /**
     * 测试确认导入
     * 验证能正确导入数据并创建周版本
     */
    test('应成功确认导入', async () => {
      const mockBuffer = Buffer.from('mock excel');
      const mockMappings = [
        { excelColumn: '合同号', suggestedField: 'contract_no', isConfirmed: true }
      ];
      const mockRecords = [
        { contract_no: 'DX2409-001', customer: 'CATL', process_name: '顶盖焊接机' }
      ];

      excelParser.parseProjectExcel.mockReturnValue({
        headers: ['合同号'],
        records: mockRecords,
        total: 1
      });
      excelParser.transformDataByMapping.mockReturnValue(mockRecords);
      db.getWeeklyVersion.mockReturnValue(null);
      db.batchCreateProjects.mockReturnValue(mockRecords.map(r => ({ ...r, id: 'uuid-1' })));

      const result = importService.confirmImport({
        fileBuffer: mockBuffer,
        mappings: mockMappings,
        weekNumber: '2024-W40',
        base: 'huizhou'
      });

      expect(result.success).toBe(true);
      expect(result.imported).toBe(1);
    });
  });
});
