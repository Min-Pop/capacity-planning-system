/**
 * Excel 解析工具单元测试
 * 测试 Excel 文件读取、解析和数据转换功能
 */

// 模拟 xlsx 库
jest.mock('xlsx', () => ({
  readFile: jest.fn(),
  utils: {
    sheet_to_json: jest.fn()
  }
}));

const XLSX = require('xlsx');
const excelParser = require('../../src/utils/excelParser');

describe('Excel 解析工具测试', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('文件读取', () => {
    /**
     * 测试成功读取 Excel 文件
     * 验证能正确读取 Excel 文件并返回工作表
     */
    test('应成功读取 Excel 文件', () => {
      // 模拟工作簿数据
      const mockWorkbook = {
        SheetNames: ['项目清单', '人力配置'],
        Sheets: {
          '项目清单': { A1: { v: '项目编号' } },
          '人力配置': { A1: { v: '员工编号' } }
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);

      const result = excelParser.readExcel('/tmp/test.xlsx');

      expect(XLSX.readFile).toHaveBeenCalledWith('/tmp/test.xlsx', expect.any(Object));
      expect(result.SheetNames).toContain('项目清单');
    });

    /**
     * 测试文件不存在错误
     * 验证文件不存在时抛出错误
     */
    test('文件不存在时应抛出错误', () => {
      XLSX.readFile.mockImplementation(() => {
        throw new Error('文件不存在');
      });

      expect(() => {
        excelParser.readExcel('/tmp/nonexistent.xlsx');
      }).toThrow('文件不存在');
    });

    /**
     * 测试空文件处理
     * 验证空文件返回空结果
     */
    test('空文件应返回空结果', () => {
      XLSX.readFile.mockReturnValue({
        SheetNames: [],
        Sheets: {}
      });

      const result = excelParser.readExcel('/tmp/empty.xlsx');

      expect(result.SheetNames).toHaveLength(0);
    });
  });

  describe('工作表解析', () => {
    /**
     * 测试解析单个工作表
     * 验证能将工作表转换为 JSON 数据
     */
    test('应正确解析工作表为 JSON', () => {
      const mockSheet = { A1: { v: '编号' }, B1: { v: '名称' } };
      const mockData = [
        { 编号: 'PRJ-001', 名称: '项目1' },
        { 编号: 'PRJ-002', 名称: '项目2' }
      ];

      XLSX.utils.sheet_to_json.mockReturnValue(mockData);

      const result = excelParser.parseSheet(mockSheet);

      expect(XLSX.utils.sheet_to_json).toHaveBeenCalledWith(mockSheet, expect.any(Object));
      expect(result).toEqual(mockData);
    });

    /**
     * 测试自定义表头映射
     * 验证能使用自定义表头映射
     */
    test('应支持自定义表头映射', () => {
      const mockData = [
        { 'Project Code': 'PRJ-001', 'Project Name': '项目1' }
      ];
      XLSX.utils.sheet_to_json.mockReturnValue(mockData);

      const headerMap = {
        'Project Code': 'project_code',
        'Project Name': 'name'
      };

      const result = excelParser.parseSheet({}, { headerMap });

      expect(result[0]).toHaveProperty('project_code', 'PRJ-001');
    });

    /**
     * 测试跳过空行
     * 验证空行被正确跳过
     */
    test('应跳过空行', () => {
      const mockData = [
        { 编号: 'PRJ-001', 名称: '项目1' },
        { 编号: '', 名称: '' },  // 空行
        { 编号: 'PRJ-002', 名称: '项目2' }
      ];
      XLSX.utils.sheet_to_json.mockReturnValue(mockData);

      const result = excelParser.parseSheet({}, { skipEmpty: true });

      expect(result).toHaveLength(2);
    });

    /**
     * 测试数据类型转换
     * 验证日期和数字类型正确转换
     */
    test('应正确转换数据类型', () => {
      const mockData = [
        { 
          编号: 'PRJ-001',
          日期: new Date('2024-01-15'),
          数量: 500
        }
      ];
      XLSX.utils.sheet_to_json.mockReturnValue(mockData);

      const result = excelParser.parseSheet({}, { 
        typeConverters: {
          日期: (val) => val.toISOString().split('T')[0]
        }
      });

      expect(result[0].日期).toBe('2024-01-15');
    });
  });

  describe('多工作表处理', () => {
    /**
     * 测试读取多个工作表
     * 验证能读取所有工作表数据
     */
    test('应读取所有工作表', () => {
      const mockWorkbook = {
        SheetNames: ['Sheet1', 'Sheet2'],
        Sheets: {
          Sheet1: {},
          Sheet2: {}
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);
      XLSX.utils.sheet_to_json
        .mockReturnValueOnce([{ id: 1 }])
        .mockReturnValueOnce([{ id: 2 }]);

      const result = excelParser.parseAllSheets('/tmp/multi.xlsx');

      expect(Object.keys(result)).toHaveLength(2);
      expect(result.Sheet1).toBeDefined();
      expect(result.Sheet2).toBeDefined();
    });

    /**
     * 测试指定工作表读取
     * 验证能读取指定名称的工作表
     */
    test('应读取指定工作表', () => {
      const mockWorkbook = {
        SheetNames: ['项目', '人力', '其他'],
        Sheets: {
          项目: {},
          人力: {},
          其他: {}
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);
      XLSX.utils.sheet_to_json.mockReturnValue([{ data: 'test' }]);

      const result = excelParser.parseSheets('/tmp/test.xlsx', ['项目', '人力']);

      expect(Object.keys(result)).toHaveLength(2);
      expect(result.项目).toBeDefined();
    });
  });

  describe('数据验证', () => {
    /**
     * 测试必填字段验证
     * 验证必填字段检查
     */
    test('应验证必填字段', () => {
      const data = [
        { project_code: 'PRJ-001', name: '项目1' },
        { project_code: '', name: '项目2' }  // 无效
      ];

      const validation = excelParser.validateData(data, {
        required: ['project_code', 'name']
      });

      expect(validation.valid).toBe(false);
      expect(validation.errors).toHaveLength(1);
    });

    /**
     * 测试数据类型验证
     * 验证数字和日期类型检查
     */
    test('应验证数据类型', () => {
      const data = [
        { id: 1, capacity: 100, date: '2024-01-01' },
        { id: 2, capacity: 'invalid', date: '2024-01-01' }
      ];

      const validation = excelParser.validateData(data, {
        types: {
          capacity: 'number',
          date: 'date'
        }
      });

      expect(validation.valid).toBe(false);
    });

    /**
     * 测试枚举值验证
     * 验证枚举值范围检查
     */
    test('应验证枚举值', () => {
      const data = [
        { status: '进行中' },
        { status: '无效状态' }
      ];

      const validation = excelParser.validateData(data, {
        enums: {
          status: ['进行中', '规划中', '已完成']
        }
      });

      expect(validation.valid).toBe(false);
    });

    /**
     * 测试唯一性验证
     * 验证重复值检测
     */
    test('应验证唯一性', () => {
      const data = [
        { project_code: 'PRJ-001' },
        { project_code: 'PRJ-001' }  // 重复
      ];

      const validation = excelParser.validateData(data, {
        unique: ['project_code']
      });

      expect(validation.valid).toBe(false);
      expect(validation.errors[0]).toContain('重复');
    });
  });

  describe('数据清洗', () => {
    /**
     * 测试去除空白字符
     * 验证字符串字段的空白字符被去除
     */
    test('应去除字符串空白', () => {
      const data = [
        { name: '  项目名称  ', code: '  CODE  ' }
      ];

      const result = excelParser.cleanData(data);

      expect(result[0].name).toBe('项目名称');
      expect(result[0].code).toBe('CODE');
    });

    /**
     * 测试空值转换
     * 验证空字符串转换为 null
     */
    test('应将空字符串转为 null', () => {
      const data = [
        { name: '项目', description: '' }
      ];

      const result = excelParser.cleanData(data, { nullifyEmpty: true });

      expect(result[0].description).toBeNull();
    });

    /**
     * 测试字段重命名
     * 验证字段名能正确映射
     */
    test('应支持字段重命名', () => {
      const data = [
        { '项目编号': 'PRJ-001', '项目名称': '测试' }
      ];

      const result = excelParser.cleanData(data, {
        rename: {
          '项目编号': 'project_code',
          '项目名称': 'name'
        }
      });

      expect(result[0]).toHaveProperty('project_code', 'PRJ-001');
      expect(result[0]).toHaveProperty('name', '测试');
    });
  });

  describe('日期处理', () => {
    /**
     * 测试 Excel 日期序列号转换
     * 验证 Excel 日期序列号转为 JS Date
     */
    test('应正确转换 Excel 日期序列号', () => {
      // Excel 日期序列号 45242 对应 2023-11-15
      const excelDate = 45242;

      const result = excelParser.excelDateToJSDate(excelDate);

      expect(result instanceof Date).toBe(true);
      expect(result.getFullYear()).toBe(2023);
      expect(result.getMonth()).toBe(10); // 11月
    });

    /**
     * 测试日期格式标准化
     * 验证各种日期格式转为标准格式
     */
    test('应标准化日期格式', () => {
      const dates = [
        '2024-01-15',
        '2024/01/15',
        new Date('2024-01-15'),
        45242  // Excel 序列号
      ];

      dates.forEach(date => {
        const result = excelParser.normalizeDate(date);
        expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      });
    });
  });

  describe('大文件处理', () => {
    /**
     * 测试流式读取大文件
     * 验证大文件不会导致内存溢出
     */
    test('应支持流式读取', async () => {
      // 模拟大文件
      const largeData = Array(10000).fill({ id: 1, name: 'test' });
      
      XLSX.readFile.mockReturnValue({
        SheetNames: ['Sheet1'],
        Sheets: { Sheet1: {} }
      });
      XLSX.utils.sheet_to_json.mockReturnValue(largeData);

      const result = await excelParser.parseLargeFile('/tmp/large.xlsx', {
        batchSize: 1000
      });

      expect(result.totalRows).toBe(10000);
    });
  });
});
