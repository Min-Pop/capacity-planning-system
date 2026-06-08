const fs = require('fs');

const appPath = 'src/app.js';
let content = fs.readFileSync(appPath, 'utf8');

if (!content.includes('datasetsRouter')) {
  // 在 apiRouter 使用前添加 datasets 路由
  const lines = content.split('\n');
  const newLines = [];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // 找到使用 apiRouter 的地方，在前面插入 datasets 路由
    if (line.includes('app.use') && line.includes('api') && !newLines.some(l => l.includes('datasets'))) {
      newLines.push("// 数据集管理路由");
      newLines.push("const datasetsRouter = require('./routes/datasets');");
      newLines.push("app.use('/api/datasets', datasetsRouter);");
      newLines.push("");
    }
    
    newLines.push(line);
  }
  
  fs.writeFileSync(appPath, newLines.join('\n'), 'utf8');
  console.log('✓ 已添加 datasets 路由');
} else {
  console.log('✓ datasets 路由已存在');
}
