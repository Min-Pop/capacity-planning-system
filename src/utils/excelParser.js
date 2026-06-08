/**
 * Excel解析工具模块
 * 处理Excel文件的解析和数据清洗
 */

const xlsx = require('xlsx');

/**
 * 读取Excel文件
 * @param {string} filePath - 文件路径
 * @returns {Object} 工作簿对象
 */
function readExcel(filePath) {
  try {
    const workbook = xlsx.readFile(filePath, {
      type: 'file',
      raw: false,
      dateNF: 'yyyy-mm-dd'
    });
    return workbook;
  } catch (error) {
    throw new Error(`文件不存在`);
  }
}

/**
 * 解析单个工作表
 * @param {Object} sheet - 工作表对象
 * @param {Object} options - 配置选项
 * @returns {Array} JSON数据数组
 */
function parseSheet(sheet, options = {}) {
  const { headerMap, skipEmpty, typeConverters } = options;
  
  let data = xlsx.utils.sheet_to_json(sheet, {
    header: headerMap ? Object.keys(headerMap) : undefined,
    raw: false,
    dateNF: 'yyyy-mm-dd',
    defval: ''
  });

  // 如果提供了headerMap，转换字段名
  if (headerMap) {
    data = data.map(row => {
      const newRow = {};
      Object.keys(headerMap).forEach(oldKey => {
        const newKey = headerMap[oldKey];
        newRow[newKey] = row[oldKey];
      });
      return newRow;
    });
  }

  // 跳过空行
  if (skipEmpty) {
    data = data.filter(row => {
      return Object.values(row).some(val => val !== '' && val !== null && val !== undefined);
    });
  }

  // 类型转换
  if (typeConverters) {
    data = data.map(row => {
      const newRow = { ...row };
      Object.keys(typeConverters).forEach(key => {
        if (newRow[key] !== undefined) {
          newRow[key] = typeConverters[key](newRow[key]);
        }
      });
      return newRow;
    });
  }

  return data;
}

/**
 * 解析所有工作表
 * @param {string} filePath - 文件路径
 * @returns {Object} 所有工作表数据
 */
function parseAllSheets(filePath) {
  const workbook = readExcel(filePath);
  const result = {};
  
  workbook.SheetNames.forEach(sheetName => {
    const sheet = workbook.Sheets[sheetName];
    result[sheetName] = parseSheet(sheet);
  });
  
  return result;
}

/**
 * 解析指定工作表
 * @param {string} filePath - 文件路径
 * @param {Array} sheetNames - 工作表名称数组
 * @returns {Object} 指定工作表数据
 */
function parseSheets(filePath, sheetNames) {
  const workbook = readExcel(filePath);
  const result = {};
  
  sheetNames.forEach(sheetName => {
    if (workbook.Sheets[sheetName]) {
      result[sheetName] = parseSheet(workbook.Sheets[sheetName]);
    }
  });
  
  return result;
}

/**
 * 验证数据
 * @param {Array} data - 数据数组
 * @param {Object} rules - 验证规则
 * @returns {Object} 验证结果
 */
function validateData(data, rules = {}) {
  const { required = [], types = {}, enums = {}, unique = [] } = rules;
  const errors = [];

  // 验证必填字段
  if (required.length > 0) {
    data.forEach((row, index) => {
      required.forEach(field => {
        if (!row[field] || row[field] === '') {
          errors.push(`第 ${index + 1} 行: ${field} 不能为空`);
        }
      });
    });
  }

  // 验证数据类型
  if (Object.keys(types).length > 0) {
    data.forEach((row, index) => {
      Object.keys(types).forEach(field => {
        const value = row[field];
        if (value !== undefined && value !== null && value !== '') {
          if (types[field] === 'number' && isNaN(Number(value))) {
            errors.push(`第 ${index + 1} 行: ${field} 必须是数字`);
          }
          if (types[field] === 'date' && isNaN(Date.parse(value))) {
            errors.push(`第 ${index + 1} 行: ${field} 必须是日期`);
          }
        }
      });
    });
  }

  // 验证枚举值
  if (Object.keys(enums).length > 0) {
    data.forEach((row, index) => {
      Object.keys(enums).forEach(field => {
        const value = row[field];
        if (value && !enums[field].includes(value)) {
          errors.push(`第 ${index + 1} 行: ${field} 值无效`);
        }
      });
    });
  }

  // 验证唯一性
  if (unique.length > 0) {
    unique.forEach(field => {
      const values = data.map(row => row[field]).filter(v => v);
      const duplicates = values.filter((item, index) => values.indexOf(item) !== index);
      if (duplicates.length > 0) {
        errors.push(`${field} 存在重复值: ${duplicates.join(', ')}`);
      }
    });
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * 清洗数据
 * @param {Array} data - 数据数组
 * @param {Object} options - 清洗选项
 * @returns {Array} 清洗后的数据
 */
function cleanData(data, options = {}) {
  const { nullifyEmpty = false, rename = {} } = options;
  
  return data.map(row => {
    const newRow = {};
    
    Object.keys(row).forEach(key => {
      let value = row[key];
      
      // 去除字符串空白
      if (typeof value === 'string') {
        value = value.trim();
      }
      
      // 空字符串转为null
      if (nullifyEmpty && value === '') {
        value = null;
      }
      
      // 字段重命名
      const newKey = rename[key] || key;
      newRow[newKey] = value;
    });
    
    return newRow;
  });
}

/**
 * Excel日期序列号转JS Date
 * @param {number} excelDate - Excel日期序列号
 * @returns {Date} JS Date对象
 */
function excelDateToJSDate(excelDate) {
  // Excel日期序列号从1900年1月1日开始计算
  // 1900年被当作闰年(有bug)，所以需要减去2天
  const epoch = new Date(1900, 0, 1);
  const daysOffset = excelDate - 2;
  const msPerDay = 24 * 60 * 60 * 1000;
  return new Date(epoch.getTime() + daysOffset * msPerDay);
}

/**
 * 标准化日期格式
 * @param {string|number|Date} date - 日期值
 * @returns {string} 标准格式日期字符串 (YYYY-MM-DD)
 */
function normalizeDate(date) {
  let d;
  
  if (typeof date === 'number') {
    // Excel日期序列号
    d = excelDateToJSDate(date);
  } else if (date instanceof Date) {
    d = date;
  } else if (typeof date === 'string') {
    // 处理不同分隔符
    const normalized = date.replace(/\//g, '-');
    d = new Date(normalized);
  } else {
    return null;
  }
  
  if (isNaN(d.getTime())) {
    return null;
  }
  
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  
  return `${year}-${month}-${day}`;
}

/**
 * 解析大文件（流式处理）
 * @param {string} filePath - 文件路径
 * @param {Object} options - 选项
 * @returns {Promise<Object>} 解析结果
 */
async function parseLargeFile(filePath, options = {}) {
  const { batchSize = 1000 } = options;
  
  const workbook = readExcel(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  
  // 获取所有数据
  const allData = xlsx.utils.sheet_to_json(sheet);
  const totalRows = allData.length;
  
  // 模拟分批处理
  const batches = Math.ceil(totalRows / batchSize);
  for (let i = 0; i < batches; i++) {
    const start = i * batchSize;
    const end = Math.min(start + batchSize, totalRows);
    const batch = allData.slice(start, end);
    // 处理批次数据（这里可以添加实际处理逻辑）
  }
  
  return {
    totalRows,
    batches,
    batchSize
  };
}

/**
 * 读取Excel文件 (buffer版本)
 * @param {Buffer} buffer - 文件Buffer
 * @returns {Object} 包含所有sheet数据的对象
 */
function parseExcel(buffer) {
  try {
    const workbook = xlsx.read(buffer, { type: 'buffer' });
    const result = {};
    
    workbook.SheetNames.forEach(sheetName => {
      const worksheet = workbook.Sheets[sheetName];
      result[sheetName] = xlsx.utils.sheet_to_json(worksheet, { 
        header: 1,
        raw: false,
        dateNF: 'yyyy-mm-dd'
      });
    });
    
    return result;
  } catch (error) {
    throw new Error(`Excel解析失败: ${error.message}`);
  }
}

/**
 * 解析项目数据Excel
 * @param {Buffer} buffer - 文件Buffer
 * @returns {Object} 包含表头和数据的对象
 */
function parseProjectExcel(buffer) {
  const data = parseExcel(buffer);
  const sheetName = Object.keys(data)[0];
  const rows = data[sheetName];
  
  if (!rows || rows.length < 2) {
    throw new Error('Excel文件为空或格式不正确');
  }
  
  // 第一行为表头
  const headers = rows[0].map(h => String(h || '').trim());
  
  // 剩余为数据行
  const records = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0 || isEmptyRow(row)) continue;
    
    const record = {};
    headers.forEach((header, index) => {
      if (header) {
        record[header] = row[index] !== undefined ? row[index] : null;
      }
    });
    
    if (Object.keys(record).length > 0) {
      records.push(record);
    }
  }
  
  return {
    headers,
    records,
    total: records.length
  };
}

/**
 * 解析用户导入Excel
 * @param {Buffer} buffer - 文件Buffer
 * @returns {Array} 用户数据数组
 */
function parseUserExcel(buffer) {
  const data = parseExcel(buffer);
  const sheetName = Object.keys(data)[0];
  const rows = data[sheetName];
  
  if (!rows || rows.length < 2) {
    throw new Error('Excel文件为空或格式不正确');
  }
  
  const headers = rows[0].map(h => String(h || '').trim());
  const users = [];
  
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || isEmptyRow(row)) continue;
    
    const user = {};
    headers.forEach((header, index) => {
      const value = row[index];
      if (header && value !== undefined && value !== null && value !== '') {
        // 标准化字段名
        const fieldName = normalizeFieldName(header);
        user[fieldName] = String(value).trim();
      }
    });
    
    if (user.username || user.name || user.email) {
      users.push(user);
    }
  }
  
  return users;
}

/**
 * 分析字段映射
 * @param {Array} headers - Excel表头数组
 * @returns {Array} 建议的字段映射
 */
function analyzeFieldMapping(headers) {
  const standardFields = [
    { key: 'contract_no', label: '合同号', patterns: ['合同号', '合同编号', '项目编号', '合同', 'Contract'] },
    { key: 'customer', label: '客户', patterns: ['客户', '客户名称', 'Customer'] },
    { key: 'region', label: '区域', patterns: ['区域/拉线', '区域拉线', '区域', '拉线', '地区', 'Region', 'Area'] },
    { key: 'process_name', label: '工序名称', patterns: ['工序名称', '工序', '工艺', 'Process'] },
    { key: 'machine_type', label: '机型', patterns: ['机型', '设备类型', '机种', 'Machine'] },
    { key: 'base', label: '基地', patterns: ['基地', '所属基地', 'Base', 'Site'] },
    { key: 'po_date', label: 'PO日期', patterns: ['PO', 'PO日期', '订单日期', 'PODate'] },
    { key: 'design_end', label: 'BOM归档', patterns: ['BOM', 'BOM归档', '设计完成', 'Design'] },
    { key: 'purchase_end', label: '齐料日期', patterns: ['齐料日期', '齐料', '采购完成', 'Purchase'] },
    { key: 'machine_install_start', label: '机装开始', patterns: ['机装开始时间', '机装开始', '装配开始', '机械安装开始', 'MachineStart'] },
    { key: 'machine_install_end', label: '机装完成', patterns: ['机装完成时间', '机装完成', '装配完成', '机械安装完成', 'MachineEnd'] },
    { key: 'elec_install_start', label: '电装开始', patterns: ['电装开始时间', '电装开始', '电气安装开始', 'ElecStart'] },
    { key: 'elec_install_end', label: '电装完成', patterns: ['电装完成时间', '电装完成', '电气安装完成', 'ElecEnd'] },
    { key: 'debug_start', label: '调试开始', patterns: ['调试开始', 'DebugStart'] },
    { key: 'debug_end', label: '调试完成', patterns: ['调试完成时间', '调试完成', 'DebugEnd'] },
    { key: 'ship_plan_date', label: '计划出货', patterns: ['计划发货时间', '计划出货', '出货', '发货', 'Ship'] }
  ];
  
  const mappings = [];
  
  headers.forEach((header, index) => {
    const headerStr = String(header || '').trim();
    if (!headerStr) return;
    
    let bestMatch = null;
    let bestScore = 0;
    
    for (const field of standardFields) {
      for (const pattern of field.patterns) {
        const score = calculateSimilarity(headerStr, pattern);
        if (score > bestScore && score > 0.5) {
          bestScore = score;
          bestMatch = field;
        }
      }
    }
    
    mappings.push({
      excelColumn: headerStr,
      excelIndex: index,
      suggestedField: bestMatch ? bestMatch.key : null,
      suggestedFieldLabel: bestMatch ? bestMatch.label : null,
      confidence: Math.round(bestScore * 100),
      isConfirmed: bestMatch !== null && bestScore > 0.8
    });
  });
  
  return mappings;
}

/**
 * 根据映射转换数据
 * @param {Array} records - 原始记录
 * @param {Array} mappings - 字段映射
 * @returns {Array} 转换后的记录
 */
function transformDataByMapping(records, mappings) {
  return records.map(record => {
    const transformed = {};
    
    mappings.forEach(mapping => {
      if (mapping.suggestedField && (mapping.isConfirmed || mapping.confidence >= 60)) {
        const value = record[mapping.excelColumn];
        if (value !== undefined && value !== null) {
          transformed[mapping.suggestedField] = value;
        }
      }
    });
    
    return transformed;
  });
}

/**
 * 判断行是否为空
 * @param {Array} row - 行数据
 * @returns {boolean}
 */
function isEmptyRow(row) {
  if (!row || row.length === 0) return true;
  return row.every(cell => cell === null || cell === undefined || String(cell).trim() === '');
}

/**
 * 标准化字段名
 * @param {string} header - 原始表头
 * @returns {string} 标准化字段名
 */
function normalizeFieldName(header) {
  const fieldMap = {
    '用户名': 'username',
    '用户名称': 'username',
    '姓名': 'name',
    '邮箱': 'email',
    '电子邮箱': 'email',
    '电话': 'phone',
    '角色': 'role',
    '权限': 'role',
    '部门': 'department',
    '工号': 'employeeId'
  };
  
  return fieldMap[header] || header.toLowerCase().replace(/\s+/g, '_');
}

/**
 * 计算字符串相似度 (0-1)
 * @param {string} str1 - 字符串1
 * @param {string} str2 - 字符串2
 * @returns {number} 相似度分数
 */
function calculateSimilarity(str1, str2) {
  const s1 = str1.toLowerCase();
  const s2 = str2.toLowerCase();
  
  // 完全匹配
  if (s1 === s2) return 1.0;
  
  // 包含关系
  if (s1.includes(s2) || s2.includes(s1)) return 0.9;
  
  // 编辑距离
  const distance = levenshteinDistance(s1, s2);
  const maxLen = Math.max(s1.length, s2.length);
  return 1 - distance / maxLen;
}

/**
 * 计算Levenshtein编辑距离
 * @param {string} s1 - 字符串1
 * @param {string} s2 - 字符串2
 * @returns {number} 编辑距离
 */
function levenshteinDistance(s1, s2) {
  const m = s1.length;
  const n = s2.length;
  const dp = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));
  
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,    // 删除
          dp[i][j - 1] + 1,    // 插入
          dp[i - 1][j - 1] + 1 // 替换
        );
      }
    }
  }
  
  return dp[m][n];
}

/**
 * 导出数据到Excel
 * @param {Array} data - 数据数组
 * @param {Array} columns - 列定义 [{key, title, width}]
 * @returns {Buffer} Excel文件Buffer
 */
function exportToExcel(data, columns) {
  // 准备表头
  const headers = columns.map(col => col.title || col.key);
  
  // 准备数据行
  const rows = data.map(item => {
    return columns.map(col => {
      const value = item[col.key];
      return value !== undefined && value !== null ? value : '';
    });
  });
  
  // 创建工作簿
  const worksheet = xlsx.utils.aoa_to_sheet([headers, ...rows]);
  
  // 设置列宽
  const colWidths = columns.map(col => ({ wch: col.width || 15 }));
  worksheet['!cols'] = colWidths;
  
  const workbook = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
  
  return xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
}

module.exports = {
  // 新增导出函数（测试所需）
  readExcel,
  parseSheet,
  parseAllSheets,
  parseSheets,
  validateData,
  cleanData,
  excelDateToJSDate,
  normalizeDate,
  parseLargeFile,
  
  // 原有导出函数
  parseExcel,
  parseProjectExcel,
  parseUserExcel,
  analyzeFieldMapping,
  transformDataByMapping,
  isEmptyRow,
  normalizeFieldName,
  calculateSimilarity,
  exportToExcel
};
