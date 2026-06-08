#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
页面优化脚本 - 统一所有导航页面的布局和样式
"""

import os
import re

VIEWS_DIR = 'public/views'

# 页面配置
PAGES = {
    'projects.html': {'active': 'projects', 'title': '项目列表'},
    'import.html': {'active': 'import', 'title': '数据导入'},
    'machine-types.html': {'active': 'machine-types', 'title': '机型配置'},
    'manpower.html': {'active': 'manpower', 'title': '人力配置'},
    'users.html': {'active': 'users', 'title': '用户管理'},
    'weekly-report.html': {'active': 'weekly-report', 'title': '周报'},
}

# 统一的样式引用
STYLE_LINKS = '''  <link rel="stylesheet" href="../css/style.css">
  <link rel="stylesheet" href="../css/dashboard-ui-fix.css">
  <link rel="stylesheet" href="../css/dashboard-nav-fix.css">
  <link rel="stylesheet" href="../css/dialog-fix.css">'''

# 统一的头部导航
HEADER_TEMPLATE = '''    <!-- 顶部导航 -->
    <header class="top-header">
      <div class="logo">
        <div class="logo-icon">CP</div>
        <span>产能规划系统</span>
      </div>
      
      <nav class="nav-menu">
        <a href="dashboard.html" class="nav-item{dashboard_active}">📊 看板</a>
        <a href="projects.html" class="nav-item{projects_active}">📋 项目列表</a>
        <a href="import.html" class="nav-item{import_active}">📁 数据导入</a>
        <a href="machine-types.html" class="nav-item{machine_types_active}">⚙️ 机型配置</a>
        <a href="manpower.html" class="nav-item{manpower_active}">👥 人力配置</a>
        <a href="users.html" class="nav-item{users_active}">🔐 用户管理</a>
        <a href="weekly-report.html" class="nav-item{weekly_report_active}">📄 周报</a>
      </nav>
      
      <div class="user-info">
        <span class="username">加载中...</span>
        <button class="btn btn-secondary btn-sm" id="btn-logout">退出</button>
      </div>
    </header>'''

def get_active_class(page_active, current_active):
    """获取活动状态的CSS类"""
    return ' active' if page_active == current_active else ''

def optimize_page(filename, config):
    """优化单个页面"""
    filepath = os.path.join(VIEWS_DIR, filename)
    
    if not os.path.exists(filepath):
        print(f"❌ 文件不存在: {filename}")
        return False
    
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # 检查是否已经优化过
    if 'dashboard-nav-fix.css' in content:
        print(f"⏭️  已优化，跳过: {filename}")
        return True
    
    # 1. 替换样式引用
    style_pattern = r'<link rel="stylesheet" href="../css/style\.css">'
    content = re.sub(style_pattern, STYLE_LINKS, content)
    
    # 2. 移除侧边栏
    sidebar_pattern = r'<!-- 侧边.*?<aside class="sidebar">.*?</aside>\s*'
    content = re.sub(sidebar_pattern, '', content, flags=re.DOTALL)
    
    # 3. 生成导航栏
    current_active = config['active']
    header = HEADER_TEMPLATE.format(
        dashboard_active=get_active_class('dashboard', current_active),
        projects_active=get_active_class('projects', current_active),
        import_active=get_active_class('import', current_active),
        machine_types_active=get_active_class('machine-types', current_active),
        manpower_active=get_active_class('manpower', current_active),
        users_active=get_active_class('users', current_active),
        weekly_report_active=get_active_class('weekly-report', current_active),
    )
    
    # 4. 替换顶部导航
    nav_pattern = r'<!-- 顶部导航 -->\s*<header class="top-header">.*?</header>'
    content = re.sub(nav_pattern, header, content, flags=re.DOTALL)
    
    # 5. 确保引入必要的脚本
    if 'utils.js' not in content:
        script_addition = '''  <script src="../js/utils.js"></script>
  <script src="../js/api.js"></script>
  <script src="../js/auth.js"></script>
'''
        # 在 </body> 前添加
        content = content.replace('</body>', script_addition + '</body>')
    
    # 保存优化后的文件
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
    
    print(f"✅ 已优化: {filename}")
    return True

def main():
    print("开始优化页面...\n")
    
    success_count = 0
    for filename, config in PAGES.items():
        if optimize_page(filename, config):
            success_count += 1
    
    print(f"\n优化完成: {success_count}/{len(PAGES)} 个页面")

if __name__ == '__main__':
    main()
