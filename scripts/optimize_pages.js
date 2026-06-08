/**
 * 页面优化脚本
 * 统一优化所有导航页面的布局和样式
 */

const fs = require('fs');
const path = require('path');

const VIEWS_DIR = path.join(__dirname, '../public/views');

// 统一的页面头部模板
const getHeaderTemplate = (activePage, title) => `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} - 产能规划系统</title>
  
  <script src="https://cdn.jsdelivr.net/npm/moment@2.29.4/min/moment.min.js"></script>
  
  <link rel="stylesheet" href="../css/style.css">
  <link rel="stylesheet" href="../css/dashboard-ui-fix.css">
  <link rel="stylesheet" href="../css/dashboard-nav-fix.css">
  <link rel="stylesheet" href="../css/dialog-fix.css">
</head>
<body>
  <div class="page-container">
    <!-- 顶部导航 -->
    <header class="top-header">
      <div class="logo">
        <div class="logo-icon">CP</div>
        <span>产能规划系统</span>
      </div>
      
      <nav class="nav-menu">
        <a href="dashboard.html" class="nav-item${activePage === 'dashboard' ? ' active' : ''}">📊 看板</a>
        <a href="projects.html" class="nav-item${activePage === 'projects' ? ' active' : ''}">📋 项目列表</a>
        <a href="import.html" class="nav-item${activePage === 'import' ? ' active' : ''}">📁 数据导入</a>
        <a href="machine-types.html" class="nav-item${activePage === 'machine-types' ? ' active' : ''}">⚙️ 机型配置</a>
        <a href="manpower.html" class="nav-item${activePage === 'manpower' ? ' active' : ''}">👥 人力配置</a>
        <a href="users.html" class="nav-item${activePage === 'users' ? ' active' : ''}">🔐 用户管理</a>
        <a href="weekly-report.html" class="nav-item${activePage === 'weekly-report' ? ' active' : ''}">📄 周报</a>
      </nav>
      
      <div class="user-info">
        <span class="username">加载中...</span>
        <button class="btn btn-secondary btn-sm" id="btn-logout">退出</button>
      </div>
    </header>

    <!-- 主内容区 -->
    <main class="main-content">`;

// 需要优化的页面配置
const pages = [
  { file: 'projects.html', active: 'projects', title: '项目列表' },
  { file: 'import.html', active: 'import', title: '数据导入' },
  { file: 'machine-types.html', active: 'machine-types', title: '机型配置' },
  { file: 'manpower.html', active: 'manpower', title: '人力配置' },
  { file: 'users.html', active: 'users', title: '用户管理' },
  { file: 'weekly-report.html', active: 'weekly-report', title: '周报' }
];

// 优化单个页面
function optimizePage(pageConfig) {
  const filePath = path.join(VIEWS_DIR, pageConfig.file);
  
  if (!fs.existsSync(filePath)) {
    console.log(`❌ 文件不存在: ${pageConfig.file}`);
    return false;
  }
  
  let content = fs.readFileSync(filePath, 'utf8');
  
  // 检查是否已经优化过
  if (content.includes('dashboard-nav-fix.css')) {
    console.log(`⏭️  已优化，跳过: ${pageConfig.file}`);
    return true;
  }
  
  // 提取 body 内容（保留主内容区）
  const bodyMatch = content.match(/<main class="main-content">([\s\S]*)<\/main>/);
  if (!bodyMatch) {
    console.log(`⚠️  无法解析主内容区: ${pageConfig.file}`);
    return false;
  }
  
  let mainContent = bodyMatch[1];
  
  // 提取 script 标签（保留原有脚本）
  const scriptMatches = content.match(/<script>[\s\S]*?<\/script>/g) || [];
  const externalScripts = content.match(/<script src="[^"]+"><\/script>/g) || [];
  
  // 构建新页面
  const newContent = `${getHeaderTemplate(pageConfig.active, pageConfig.title)}
${mainContent}
    </main>
  </div>

  <script src="../js/utils.js"></script>
  <script src="../js/api.js"></script>
  <script src="../js/auth.js"></script>
${scriptMatches.join('\n')}
</body>
</html>`;
  
  // 备份原文件
  const backupPath = filePath + '.backup';
  fs.writeFileSync(backupPath, content);
  
  // 写入新内容
  fs.writeFileSync(filePath, newContent);
  
  console.log(`✅ 已优化: ${pageConfig.file}`);
  return true;
}

// 主函数
function main() {
  console.log('开始优化页面...\n');
  
  let successCount = 0;
  
  pages.forEach(page => {
    if (optimizePage(page)) {
      successCount++;
    }
  });
  
  console.log(`\n优化完成: ${successCount}/${pages.length} 个页面`);
}

main();
