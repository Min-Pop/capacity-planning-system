/**
 * 安全工具 - XSS 防护
 */

const Security = {
  /**
   * 转义 HTML 特殊字符
   * @param {string} text - 原始文本
   * @returns {string} 转义后的文本
   */
  escapeHtml(text) {
    if (text == null) return '';
    const str = String(text);
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  /**
   * 安全地设置元素的 HTML 内容
   * 只转义变量部分，保留静态 HTML
   * @param {HTMLElement} element - 目标元素
   * @param {string} html - HTML 模板
   * @param {Object} vars - 需要转义的变量
   */
  safeHtml(element, html, vars = {}) {
    let result = html;
    for (const [key, value] of Object.entries(vars)) {
      const escaped = this.escapeHtml(value);
      result = result.replace(new RegExp(`{{${key}}}`, 'g'), escaped);
    }
    element.innerHTML = result;
  },

  /**
   * 安全地创建表格行
   * @param {HTMLElement} tbody - 表格体元素
   * @param {Array<Object>} rows - 行数据
   * @param {Function} rowRenderer - 行渲染函数，返回 { html, vars }
   */
  safeTableRows(tbody, rows, rowRenderer) {
    tbody.innerHTML = '';
    rows.forEach(row => {
      const tr = document.createElement('tr');
      const rendered = rowRenderer(row);
      if (typeof rendered === 'string') {
        // 如果返回字符串，使用 escapeHtml
        tr.innerHTML = this.escapeHtml(rendered);
      } else if (rendered.html) {
        // 如果返回对象，使用模板替换
        this.safeHtml(tr, rendered.html, rendered.vars || {});
      } else {
        // 使用 textContent 设置纯文本
        Object.entries(rendered).forEach(([key, value]) => {
          const td = document.createElement('td');
          td.textContent = value != null ? value : '-';
          tr.appendChild(td);
        });
      }
      tbody.appendChild(tr);
    });
  },

  /**
   * 安全地设置文本内容
   * @param {HTMLElement} element - 目标元素
   * @param {string} text - 文本内容
   */
  safeText(element, text) {
    element.textContent = text;
  }
};

// 导出到全局
if (typeof window !== 'undefined') {
  window.Security = Security;
}
