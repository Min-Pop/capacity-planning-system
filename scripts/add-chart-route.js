const fs = require('fs');

const appPath = 'src/app.js';
let content = fs.readFileSync(appPath, 'utf8');

if (!content.includes('chartRouter')) {
  const lines = content.split('\n');
  const newLines = [];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // 找到 datasetsRouter 之后插入 chartRouter
    if (line.includes('datasetsRouter') && !newLines.some(l => l.includes('chartRouter'))) {
      newLines.push(line);
      newLines.push("");
      newLines.push("// 图表数据路由");
      newLines.push("const chartRouter = require('./routes/chart');");
      newLines.push("app.use('/api/chart', chartRouter);");
      continue;
    }
    
    newLines.push(line);
  }
  
  fs.writeFileSync(appPath, newLines.join('\n'), 'utf8');
  console.log('已添加 chart 路由');
} else {
  console.log('chart 路由已存在');
}
