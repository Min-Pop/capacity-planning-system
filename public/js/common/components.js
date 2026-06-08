/**
 * 公共组件库
 * 供所有 HTML 页面复用
 */

const CommonComponents = {
  /**
   * 确认清空所有数据弹窗
   * @param {Function} onConfirm - 确认回调
   */
  confirmClearAll(onConfirm) {
    if (!confirm('确定要清空所有导入历史吗？此操作不可恢复！')) {
      return;
    }
    if (!confirm('再次确认：将删除所有项目数据，确定继续？')) {
      return;
    }
    onConfirm();
  },

  /**
   * 显示 Toast 提示
   * @param {string} message - 消息内容
   * @param {string} type - 类型: success, error, warning
   */
  showToast(message, type = 'success') {
    const colors = {
      success: '#10b981',
      error: '#ef4444',
      warning: '#f59e0b'
    };
    
    const toast = document.createElement('div');
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 12px 24px;
      background: ${colors[type]};
      color: white;
      border-radius: 8px;
      z-index: 9999;
      font-size: 14px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      animation: slideIn 0.3s ease;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  },

  /**
   * 显示加载状态
   * @param {string} containerId - 容器ID
   * @param {string} message - 加载消息
   */
  showLoading(containerId, message = '加载中...') {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    container.innerHTML = `
      <div style="text-align: center; padding: 32px; color: #64748b;">
        <div style="font-size: 24px; margin-bottom: 8px;">⏳</div>
        <div>${message}</div>
      </div>
    `;
  },

  /**
   * 显示空状态
   * @param {string} containerId - 容器ID
   * @param {string} message - 提示消息
   */
  showEmpty(containerId, message = '暂无数据') {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    container.innerHTML = `
      <div style="text-align: center; padding: 32px; color: #64748b;">
        <div style="font-size: 48px; margin-bottom: 16px;">📭</div>
        <div>${message}</div>
      </div>
    `;
  }
};

// 添加动画样式
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  @keyframes slideOut {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(100%); opacity: 0; }
  }
`;
document.head.appendChild(style);
