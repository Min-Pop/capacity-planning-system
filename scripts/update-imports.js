const fs = require('fs');

const filePath = 'client/src/pages/Dashboard/pages/DatasetManager.jsx';
let content = fs.readFileSync(filePath, 'utf8');

// 替换为新组件的导入
content = content.replace(
  /import\s*\{\s*DatasetConfig\s*\}\s*from\s*['"]\.\.\/components\/DatasetConfig['"];?/,
  "import { DatasetConfig } from '../components/DatasetConfig';"
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('DatasetManager 已更新');
