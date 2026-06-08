/**
 * 测试设置文件
 * 在每次测试运行前执行，用于配置全局 mock 和测试工具
 */

// 设置测试时区为北京时间
process.env.TZ = 'Asia/Shanghai';

// 模拟 console 方法以避免测试输出杂乱
global.console = {
  ...console,
  // 在测试中保留 error 和 warn，但可以选择性忽略
  log: jest.fn(),
  info: jest.fn(),
  debug: jest.fn(),
};

// 全局测试工具函数

/**
 * 创建模拟的 Express 请求对象
 * @param {Object} overrides - 覆盖默认值的属性
 * @returns {Object} 模拟的请求对象
 */
global.createMockRequest = (overrides = {}) => ({
  body: {},
  params: {},
  query: {},
  headers: {},
  file: null,
  files: null,
  ...overrides
});

/**
 * 创建模拟的 Express 响应对象
 * @param {Object} overrides - 覆盖默认值的属性
 * @returns {Object} 模拟的响应对象
 */
global.createMockResponse = (overrides = {}) => {
  const res = {
    statusCode: 200,
    jsonData: null,
    sendData: null,
    
    status(code) {
      this.statusCode = code;
      return this;
    },
    
    json(data) {
      this.jsonData = data;
      return this;
    },
    
    send(data) {
      this.sendData = data;
      return this;
    },
    
    download(path, filename) {
      this.downloadPath = path;
      this.downloadFilename = filename;
      return this;
    },
    
    setHeader(key, value) {
      this.headers = this.headers || {};
      this.headers[key] = value;
      return this;
    },
    
    ...overrides
  };
  return res;
};

/**
 * 创建模拟的数据库行
 * @param {Object} data - 行数据
 * @returns {Object} 模拟的数据库行
 */
global.createMockRow = (data = {}) => ({
  id: 1,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...data
});

/**
 * 等待指定时间
 * @param {number} ms - 毫秒数
 */
global.sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// 测试生命周期钩子
beforeAll(() => {
  // 在所有测试开始前执行
  // 例如：建立数据库连接
});

afterAll(() => {
  // 在所有测试结束后执行
  // 例如：关闭数据库连接
});

beforeEach(() => {
  // 在每个测试开始前执行
  // 清理 mock 调用记录
  jest.clearAllMocks();
});

afterEach(() => {
  // 在每个测试结束后执行
  // 清理临时数据
});
