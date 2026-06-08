/**
 * SQLite 环境设置检查脚本
 * 
 * 此脚本检查系统环境是否支持 SQLite 原生模块
 * 如果不支持，会提供解决方案
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('=====================================');
console.log('SQLite 环境检查');
console.log('=====================================\n');

// 检查 1: Node.js 版本
console.log('1. 检查 Node.js 版本...');
const nodeVersion = process.version;
console.log(`   Node.js 版本: ${nodeVersion}`);
if (parseInt(nodeVersion.slice(1)) >= 18) {
  console.log('   ✓ Node.js 版本符合要求\n');
} else {
  console.log('   ✗ Node.js 版本过低，需要 >= 18.0.0\n');
}

// 检查 2: Python 环境
console.log('2. 检查 Python 环境...');
try {
  const pythonVersion = execSync('python --version', { encoding: 'utf8', stdio: 'pipe' });
  console.log(`   Python: ${pythonVersion.trim()}`);
  console.log('   ✓ Python 已安装\n');
} catch {
  console.log('   ✗ Python 未安装或不在 PATH 中');
  console.log('   注意: sqlite3/better-sqlite3 需要 Python 来编译原生模块\n');
}

// 检查 3: 已安装的包
console.log('3. 检查已安装的包...');
const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
const deps = packageJson.dependencies || {};

if (deps['sqlite3'] || deps['better-sqlite3'] || deps['@vscode/sqlite3']) {
  console.log('   ✓ SQLite 包已在 dependencies 中');
} else {
  console.log('   ✗ SQLite 包未安装');
}

if (deps['knex']) {
  console.log('   ✓ Knex.js 已安装\n');
} else {
  console.log('   ✗ Knex.js 未安装\n');
}

// 检查 4: 数据库文件
console.log('4. 检查数据库文件...');
const dbPath = path.join(__dirname, '..', 'data', 'app.db');
if (fs.existsSync(dbPath)) {
  const stats = fs.statSync(dbPath);
  console.log(`   ✓ 数据库文件已存在 (${(stats.size / 1024).toFixed(2)} KB)`);
} else {
  console.log('   ✗ 数据库文件尚未创建');
}

// 检查 5: 迁移文件
console.log('\n5. 检查迁移文件...');
const migrationsDir = path.join(__dirname, '..', 'src', 'migrations');
if (fs.existsSync(migrationsDir)) {
  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.js'));
  console.log(`   ✓ 找到 ${files.length} 个迁移文件`);
  files.forEach(f => console.log(`     - ${f}`));
} else {
  console.log('   ✗ 迁移目录不存在');
}

console.log('\n=====================================');
console.log('建议的解决方案');
console.log('=====================================\n');

console.log('方案 1: 安装 Python 和 Visual Studio Build Tools (推荐)');
console.log('  1. 从 https://www.python.org/downloads/ 安装 Python 3.11+');
console.log('  2. 勾选 "Add Python to PATH"');
console.log('  3. 安装 Visual Studio Build Tools:');
console.log('     https://visualstudio.microsoft.com/visual-cpp-build-tools/');
console.log('  4. 选择 "Desktop development with C++" workload');
console.log('  5. 重新运行 npm install sqlite3\n');

console.log('方案 2: 使用预编译二进制文件 (快速)');
console.log('  npm install better-sqlite3 --build-from-source=false\n');

console.log('方案 3: 使用 Docker (最稳定)');
console.log('  docker run --rm -v "$(pwd):/app" -w /app node:18-alpine');
console.log('    sh -c "npm install sqlite3 && npm run db:migrate"\n');

console.log('方案 4: 使用 GitHub Actions (CI/CD)');
console.log('  已创建 .github/workflows/migrate-db.yml');
console.log('  推送代码到 GitHub，Action 会自动创建数据库\n');

console.log('=====================================');
console.log('临时方案: 继续使用 JSON 数据库');
console.log('=====================================\n');
console.log('在 SQLite 环境准备好之前，可以暂时继续使用 JSON 数据库。');
console.log('所有代码已准备好支持 SQLite，切换只需要:');
console.log('  1. 安装 sqlite3 包');
console.log('  2. 运行 npm run db:migrate');
console.log('  3. 运行 node scripts/migrate-json-to-sqlite.js\n');
