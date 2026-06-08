const fs = require('fs');

const appPath = 'src/app.js';
let content = fs.readFileSync(appPath, 'utf8');

if (!content.includes('viewsRouter')) {
  const lines = content.split('\n');
  const newLines = [];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    if (line.includes('chartRouter') && !newLines.some(l => l.includes('viewsRouter'))) {
      newLines.push(line);
      newLines.push("");
      newLines.push("// 视图管理路由");
      newLines.push("const viewsRouter = require('./routes/views');");
      newLines.push("app.use('/api/views', viewsRouter);");
      continue;
    }
    
    newLines.push(line);
  }
  
  fs.writeFileSync(appPath, newLines.join('\n'), 'utf8');
  console.log('已添加 views 路由');
} else {
  console.log('views 路由已存在');
}
