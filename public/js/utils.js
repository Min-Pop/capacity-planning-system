/**
 * 产能规划系统 - 工具函数
 */

const Utils = {
  /**
   * 格式化日期
   * @param {Date|string|number} date - 日期
   * @param {string} format - 格式模板
   * @returns {string} 格式化后的日期字符串
   */
  formatDate(date, format = 'YYYY-MM-DD') {
    if (!date) return '';
    return moment(date).format(format);
  },

  /**
   * 转义 HTML 特殊字符，防止 XSS 攻击
   * @param {string} text - 需要转义的文本
   * @returns {string} 转义后的文本
   */
  escapeHtml(text) {
    if (typeof text !== 'string') return text;
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },


  /**
   * 获取当前周次
   * @param {Date|string|number} date - 日期
   * @returns {string} 周次字符串 (如: 2024W01)
   */
  getWeekString(date = new Date()) {
    const m = moment(date);
    return `${m.year()}W${String(m.week()).padStart(2, '0')}`;
  },

  /**
   * 获取周次列表
   * @param {number} count - 周次数量
   * @param {Date} startDate - 开始日期
   * @returns {Array} 周次列表
   */
  getWeekList(count = 12, startDate = new Date()) {
    const weeks = [];
    let current = moment(startDate);
    
    for (let i = 0; i < count; i++) {
      weeks.push({
        value: `${current.year()}W${String(current.week()).padStart(2, '0')}`,
        label: `${current.year()}年第${current.week()}周 (${current.format('MM-DD')}~${current.clone().add(6, 'days').format('MM-DD')})`
      });
      current.add(1, 'week');
    }
    
    return weeks;
  },

  /**
   * 获取月份列表
   * @param {number} count - 月份数量
   * @returns {Array} 月份列表
   */
  getMonthList(count = 12) {
    const months = [];
    const current = moment();
    
    for (let i = 0; i < count; i++) {
      months.push({
        value: current.format('YYYY-MM'),
        label: current.format('YYYY年M月')
      });
      current.add(1, 'month');
    }
    
    return months;
  },

  /**
   * 格式化数字
   * @param {number} num - 数字
   * @param {number} decimals - 小数位数
   * @returns {string} 格式化后的数字
   */
  formatNumber(num, decimals = 0) {
    if (num === null || num === undefined || isNaN(num)) return '-';
    return Number(num).toLocaleString('zh-CN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  },

  /**
   * 深拷贝对象
   * @param {*} obj - 要拷贝的对象
   * @returns {*} 拷贝后的对象
   */
  deepClone(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (obj instanceof Date) return new Date(obj.getTime());
    if (Array.isArray(obj)) return obj.map(item => this.deepClone(item));
    
    const cloned = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        cloned[key] = this.deepClone(obj[key]);
      }
    }
    return cloned;
  },

  /**
   * 深度合并对象
   * @param {Object} target - 目标对象
   * @param {Object} source - 源对象
   * @returns {Object} 合并后的对象
   */
  deepMerge(target, source) {
    const output = Object.assign({}, target);
    if (this.isObject(target) && this.isObject(source)) {
      Object.keys(source).forEach(key => {
        if (this.isObject(source[key])) {
          if (!(key in target)) {
            Object.assign(output, { [key]: source[key] });
          } else {
            output[key] = this.deepMerge(target[key], source[key]);
          }
        } else {
          Object.assign(output, { [key]: source[key] });
        }
      });
    }
    return output;
  },

  /**
   * 检查是否为对象
   * @param {*} item - 要检查的值
   * @returns {boolean} 是否为对象
   */
  isObject(item) {
    return item && typeof item === 'object' && !Array.isArray(item);
  },

  /**
   * 防抖函数
   * @param {Function} fn - 要执行的函数
   * @param {number} delay - 延迟时间(ms)
   * @returns {Function} 防抖后的函数
   */
  debounce(fn, delay = 300) {
    let timer = null;
    return function (...args) {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        fn.apply(this, args);
      }, delay);
    };
  },

  /**
   * 节流函数
   * @param {Function} fn - 要执行的函数
   * @param {number} interval - 间隔时间(ms)
   * @returns {Function} 节流后的函数
   */
  throttle(fn, interval = 300) {
    let lastTime = 0;
    return function (...args) {
      const now = Date.now();
      if (now - lastTime >= interval) {
        lastTime = now;
        fn.apply(this, args);
      }
    };
  },

  /**
   * 生成唯一ID
   * @returns {string} 唯一ID
   */
  generateId() {
    return 'id_' + Math.random().toString(36).substr(2, 9);
  },

  /**
   * 文件大小格式化
   * @param {number} bytes - 字节数
   * @returns {string} 格式化后的大小
   */
  formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  },

  /**
   * 读取Excel文件
   * @param {File} file - 文件对象
   * @returns {Promise} 解析后的数据
   */
  readExcel(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
          const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
          resolve({
            workbook,
            data: jsonData,
            sheetNames: workbook.SheetNames
          });
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  },

  /**
   * 导出Excel文件
   * @param {Array} data - 数据数组
   * @param {string} filename - 文件名
   * @param {Array} headers - 表头
   */
  exportExcel(data, filename, headers = null) {
    const ws = XLSX.utils.aoa_to_sheet(headers ? [headers, ...data] : data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    XLSX.writeFile(wb, filename);
  },

  /**
   * 显示消息提示
   * @param {string} message - 消息内容
   * @param {string} type - 消息类型 (success/error/warning/info)
   * @param {number} duration - 显示时长(ms)
   */
  showToast(message, type = 'info', duration = 3000) {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    const icons = {
      success: '✓',
      error: '✕',
      warning: '!',
      info: 'i'
    };
    
    toast.innerHTML = `
      <span style="font-weight:bold;width:20px;text-align:center;">${icons[type]}</span>
      <span>${message}</span>
    `;
    
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'slideIn 0.3s ease reverse';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  /**
   * 显示加载中
   * @param {string} message - 提示文字
   * @returns {Object} 关闭方法
   */
  showLoading(message = '加载中...') {
    const overlay = document.createElement('div');
    overlay.className = 'loading-overlay';
    overlay.innerHTML = `
      <div style="text-align:center;">
        <div class="spinner" style="margin:0 auto 16px;"></div>
        <div style="color:var(--text-secondary);">${message}</div>
      </div>
    `;
    document.body.appendChild(overlay);

    return {
      close: () => overlay.remove()
    };
  },

  /**
   * 确认对话框
   * @param {string} message - 确认消息
   * @param {string} title - 标题
   * @returns {Promise<boolean>} 用户选择结果
   */
  confirm(message, title = '确认') {
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      overlay.className = 'modal-overlay active';
      overlay.innerHTML = `
        <div class="modal" style="max-width:400px;">
          <div class="modal-header">
            <div class="modal-title">${title}</div>
          </div>
          <div class="modal-body">
            <p>${message}</p>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="btn-cancel">取消</button>
            <button class="btn btn-primary" id="btn-confirm">确认</button>
          </div>
        </div>
      `;

      document.body.appendChild(overlay);

      overlay.querySelector('#btn-cancel').addEventListener('click', () => {
        overlay.remove();
        resolve(false);
      });

      overlay.querySelector('#btn-confirm').addEventListener('click', () => {
        overlay.remove();
        resolve(true);
      });

      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          overlay.remove();
          resolve(false);
        }
      });
    });
  },

  /**
   * 本地存储封装
   */
  storage: {
    get(key, defaultValue = null) {
      try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : defaultValue;
      } catch {
        return defaultValue;
      }
    },
    set(key, value) {
      localStorage.setItem(key, JSON.stringify(value));
    },
    remove(key) {
      localStorage.removeItem(key);
    },
    clear() {
      localStorage.clear();
    }
  },

  /**
   * 检查设备类型
   * @returns {Object} 设备信息
   */
  deviceInfo() {
    const ua = navigator.userAgent;
    return {
      isMobile: /Mobile|Android|iPhone|iPad|iPod/i.test(ua),
      isTablet: /iPad|Tablet/i.test(ua),
      isDesktop: !/Mobile|Android|iPhone|iPad|iPod|Tablet/i.test(ua),
      isIE: /MSIE|Trident/i.test(ua),
      isChrome: /Chrome/i.test(ua) && !/Edge/i.test(ua),
      isFirefox: /Firefox/i.test(ua),
      isSafari: /Safari/i.test(ua) && !/Chrome/i.test(ua)
    };
  },

  /**
   * 设置页面标题
   * @param {string} title - 标题
   */
  setTitle(title) {
    document.title = title ? `${title} - 产能规划系统` : '产能规划系统';
  },

  /**
   * 监听窗口大小变化
   * @param {Function} callback - 回调函数
   */
  onResize(callback) {
    window.addEventListener('resize', this.debounce(callback, 200));
  },

  /**
   * 平滑滚动到元素
   * @param {string|Element} target - 目标元素
   * @param {number} offset - 偏移量
   */
  scrollTo(target, offset = 80) {
    const element = typeof target === 'string' 
      ? document.querySelector(target) 
      : target;
    
    if (element) {
      const top = element.getBoundingClientRect().top + window.pageYOffset - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  },

  /**
   * 下载文件
   * @param {Blob|string} content - 文件内容
   * @param {string} filename - 文件名
   */
  downloadFile(content, filename) {
    const blob = content instanceof Blob 
      ? content 
      : new Blob([content], { type: 'text/plain;charset=utf-8' });
    
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  /**
   * 复制文本到剪贴板
   * @param {string} text - 要复制的文本
   * @returns {Promise<boolean>} 是否成功
   */
  async copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      // 降级方案
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const result = document.execCommand('copy');
      document.body.removeChild(textarea);
      return result;
    }
  },

  /**
   * 计算数组统计信息
   * @param {Array<number>} arr - 数字数组
   * @returns {Object} 统计信息
   */
  calcStats(arr) {
    if (!arr || arr.length === 0) {
      return { sum: 0, avg: 0, max: 0, min: 0, count: 0 };
    }
    
    const nums = arr.filter(n => typeof n === 'number' && !isNaN(n));
    const sum = nums.reduce((a, b) => a + b, 0);
    
    return {
      sum,
      avg: sum / nums.length,
      max: Math.max(...nums),
      min: Math.min(...nums),
      count: nums.length
    };
  },

  /**
   * 根据字段分组
   * @param {Array} arr - 数组
   * @param {string} key - 分组字段
   * @returns {Object} 分组结果
   */
  groupBy(arr, key) {
    return arr.reduce((result, item) => {
      const groupKey = item[key];
      if (!result[groupKey]) {
        result[groupKey] = [];
      }
      result[groupKey].push(item);
      return result;
    }, {});
  },

  /**
   * 数组去重
   * @param {Array} arr - 数组
   * @param {string} key - 对象字段(可选)
   * @returns {Array} 去重后的数组
   */
  unique(arr, key = null) {
    if (!key) {
      return [...new Set(arr)];
    }
    const seen = new Set();
    return arr.filter(item => {
      const val = item[key];
      if (seen.has(val)) return false;
      seen.add(val);
      return true;
    });
  }
};

// 全局暴露
window.Utils = Utils;
