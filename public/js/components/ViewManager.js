/**
 * 视图管理组件
 * 支持保存/加载/删除视图配置
 * 
 * 使用示例：
 * const viewManager = new ViewManager({
 *   storageKey: 'myPageViews',
 *   container: '#viewContainer',
 *   onLoad: (config) => { ... },
 *   getCurrentConfig: () => ({ ... }) // 返回当前配置
 * });
 */

class ViewManager {
    constructor(options) {
        this.storageKey = options.storageKey || 'views';
        this.container = document.querySelector(options.container);
        this.onLoad = options.onLoad || (() => {});
        this.getCurrentConfig = options.getCurrentConfig || (() => ({}));
        
        this.views = {};
        this.currentView = null;
        
        this.init();
    }
    
    init() {
        this.loadFromStorage();
        this.render();
        this.bindEvents();
    }
    
    loadFromStorage() {
        const saved = localStorage.getItem(this.storageKey);
        this.views = saved ? JSON.parse(saved) : {};
    }
    
    saveToStorage() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.views));
    }
    
    render() {
        if (!this.container) return;
        
        this.container.innerHTML = `
            <div class="view-manager">
                <span class="view-label">视图:</span>
                <select class="view-select">
                    <option value="">加载已保存视图...</option>
                    ${Object.keys(this.views).map(name => `
                        <option value="${name}" ${name === this.currentView ? 'selected' : ''}>${name}</option>
                    `).join('')}
                </select>
                <input type="text" class="view-name-input" placeholder="新视图名称">
                <button class="btn-save-view">保存</button>
                <button class="btn-delete-view">删除</button>
            </div>
        `;
        
        this.select = this.container.querySelector('.view-select');
        this.nameInput = this.container.querySelector('.view-name-input');
    }
    
    bindEvents() {
        if (!this.container) return;
        
        // 加载视图
        this.select.addEventListener('change', (e) => {
            const name = e.target.value;
            if (name) {
                this.loadView(name);
            }
        });
        
        // 保存视图
        this.container.querySelector('.btn-save-view').addEventListener('click', () => {
            this.saveCurrentView();
        });
        
        // 删除视图
        this.container.querySelector('.btn-delete-view').addEventListener('click', () => {
            this.deleteCurrentView();
        });
    }
    
    saveView(name, config) {
        if (!name || name.trim() === '') {
            alert('请输入视图名称');
            return false;
        }
        
        this.views[name] = {
            ...config,
            savedAt: new Date().toISOString()
        };
        
        this.saveToStorage();
        this.render();
        this.select.value = name;
        this.currentView = name;
        
        return true;
    }
    
    saveCurrentView() {
        const name = this.nameInput.value.trim();
        if (!name) {
            alert('请输入视图名称');
            return;
        }
        
        const config = this.getCurrentConfig();
        if (this.saveView(name, config)) {
            this.nameInput.value = '';
            alert(`视图"${name}"已保存`);
        }
    }
    
    loadView(name) {
        const config = this.views[name];
        if (!config) return;
        
        this.currentView = name;
        this.onLoad(config);
    }
    
    deleteView(name) {
        if (!name) {
            alert('请先选择要删除的视图');
            return;
        }
        
        if (!confirm(`确定要删除视图"${name}"吗？`)) return;
        
        delete this.views[name];
        this.saveToStorage();
        this.render();
        this.currentView = null;
    }
    
    deleteCurrentView() {
        const name = this.select.value;
        this.deleteView(name);
    }
    
    getViewNames() {
        return Object.keys(this.views);
    }
    
    getViewConfig(name) {
        return this.views[name] || null;
    }
    
    clearAll() {
        this.views = {};
        this.saveToStorage();
        this.render();
        this.currentView = null;
    }
    
    exportViews() {
        return JSON.stringify(this.views, null, 2);
    }
    
    importViews(json) {
        try {
            const views = JSON.parse(json);
            this.views = { ...this.views, ...views };
            this.saveToStorage();
            this.render();
            return true;
        } catch (e) {
            console.error('导入视图失败:', e);
            return false;
        }
    }
}

// 兼容模块导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ViewManager;
}
