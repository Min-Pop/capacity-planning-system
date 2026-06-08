# 技术债务全面检查报告

**项目**: WPS-Project (产能规划与人力匹配看板系统)  
**检查日期**: 2026-04-09  
**检查范围**: 后端API、前端代码、数据库、安全、性能、构建、文档

---

## 摘要

| 级别 | 问题数量 | 说明 |
|------|----------|------|
| **P0 (严重)** | 8 | 安全风险、数据丢失风险、系统稳定性问题 |
| **P1 (高)** | 15 | 代码质量问题、性能问题、可维护性问题 |
| **P2 (中)** | 12 | 文档缺失、代码规范问题、优化建议 |

---

## P0 级别问题 (严重)

### 1. 密码哈希算法不安全 [安全]
- **位置**: `src/services/auth/password.js`
- **问题**: 使用自定义的简单字符串哈希算法，没有 salt，不是标准密码哈希算法
- **风险**: 
  - 密码极易被彩虹表攻击破解
  - 相同密码产生相同哈希，容易被批量破解
  - 不符合安全标准
- **当前代码**:
```javascript
function hashPassword(password) {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
        const char = password.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return 'hash_' + Math.abs(hash).toString(16);
}
```
- **修复建议**: 使用 bcrypt、scrypt 或 Argon2 标准库

### 2. JWT_SECRET 硬编码 [安全]
- **位置**: `src/services/auth/password.js:6`
- **问题**: JWT 密钥使用硬编码默认值
```javascript
const JWT_SECRET = process.env.JWT_SECRET || 'capacity-planning-secret-key-2026';
```
- **风险**: 密钥泄漏导致 Token 可被伪造
- **修复建议**: 强制从环境变量读取，拒绝使用默认值

### 3. 统计路由缺少鉴权保护 [安全]
- **位置**: `src/routes/stats.js`
- **问题**: 所有统计API路由（`/phase`, `/projects`, `/load`, `/bases`）都未使用 `authMiddleware`
- **风险**: 敏感业务数据可被未授权访问
- **代码**:
```javascript
// const { authMiddleware } = require('../middleware/auth');  // 第9行被注释
router.get('/phase', asyncHandler(async (req, res) => {  // 第21行无鉴权
```
- **修复建议**: 取消注释鉴权中间件并应用到所有路由

### 2. 多处 innerHTML 使用存在 XSS 风险 [安全]
- **位置**: `public/views/*.html` (多处)
- **问题**: 直接将用户输入或API返回数据插入 innerHTML
- **受影响文件**:
  - `analysis-demo.html:435`
  - `capacity-planning.html:599`
  - `import.html:1048, 1183`
  - `weekly-report.html:516, 587`
- **示例**:
```javascript
document.getElementById('chart4').innerHTML = html;  // html来自外部数据
```
- **修复建议**: 使用 `textContent` 或模板字符串转义

### 3. 数据库文件过大且缺少备份机制 [数据安全]
- **位置**: `data/db.json`
- **问题**: 数据库文件 307,770 行，单文件存储所有数据
- **风险**: 文件损坏导致全部数据丢失，无自动备份
- **修复建议**: 
  - 迁移到 SQLite (已在进行中)
  - 实现定期自动备份
  - 数据分表存储

### 4. JWT Token 存储在 localStorage [安全]
- **位置**: `public/js/auth.js`, `public/js/api.js`
- **问题**: 认证令牌存储在 localStorage，易受 XSS 攻击窃取
- **代码**:
```javascript
localStorage.setItem(this.TOKEN_KEY, result.token);
```
- **修复建议**: 使用 httpOnly Cookie 存储 Token

### 5. 文件上传缺少大小和类型限制 [安全]
- **位置**: `src/routes/upload.js`, `src/routes/upload-real.js`
- **问题**: 上传接口没有严格的文件大小和类型校验
- **风险**: 恶意文件上传、DoS 攻击
- **修复建议**: 添加文件大小限制（如 10MB）和 MIME 类型白名单

### 6. 全局错误处理不一致 [稳定性]
- **位置**: `src/middleware/error.js` vs `src/middleware/errorHandler.js`
- **问题**: 两个错误处理中间件文件，可能导致重复处理或遗漏
- **修复建议**: 合并为一个统一的错误处理中间件

### 7. 硬编码 API 基础 URL [配置]
- **位置**: `public/js/api.js:9`
- **问题**: API 地址硬编码
```javascript
baseURL: localStorage.getItem('api_base_url') || 'http://localhost:3004/api',
```
- **风险**: 生产环境配置泄漏，环境切换困难
- **修复建议**: 使用环境变量或配置文件

### 8. 用户密码重置后明文返回 [安全]
- **位置**: `src/routes/auth.js:152`
- **问题**: 重置密码后返回明文新密码
```javascript
data: { newPassword }
```
- **修复建议**: 不返回密码，改用邮件发送或强制用户修改

---

## P1 级别问题 (高)

### 9. 请求参数缺少验证 [API质量]
- **位置**: 多个路由文件
- **问题**: 大部分路由直接使用 `req.body`、`req.query` 而未验证
- **示例**:
```javascript
const { base, month, personnel, working_hours, notes } = req.body;  // manpower.js:42
```
- **修复建议**: 使用 Joi 或 express-validator 进行参数校验

### 10. 响应格式不统一 [API质量]
- **位置**: 所有路由文件
- **问题**: 不同路由返回不同格式的响应
  - 有些使用 `{ success: true, data: ... }`
  - 有些使用 `{ error: '...' }`
  - 有些直接返回数据
- **统计**: 至少3种不同的响应格式在使用中
- **修复建议**: 统一响应格式中间件

### 11. 分页实现不完整 [性能]
- **位置**: `src/routes/datasets.js:240`
- **问题**: 只有部分接口实现了分页，大部分列表接口返回全部数据
- **修复建议**: 所有列表接口实现分页，默认 pageSize = 50

### 12. TODO 和 FIXME 未处理 [代码质量]
- **位置**: `src/routes/chart.js`
- **问题**:
```javascript
// TODO: 保存到数据库 (第169行)
// TODO: 从数据库获取 (第194行)
```
- **修复建议**: 完成或移除 TODO

### 13. 过长的函数 [代码质量]
- **位置**: `src/config/stageConfig.js:113`
- **问题**: `calculateStageDemand` 函数超过50行
- **修复建议**: 拆分为更小的函数

### 14. 重复代码 [代码质量]
- **位置**: `src/routes/upload.js` 和 `src/routes/upload-real.js`
- **问题**: 两个文件有大量重复的上传处理逻辑
- **修复建议**: 提取公共逻辑到服务层

### 15. 缺少索引 [数据库]
- **位置**: `src/migrations/*.js`
- **问题**: 数据库表缺少必要的索引
- **修复建议**: 为常用查询字段添加索引
  - `projects.week_number`
  - `projects.base`
  - `projects.contract_no`

### 16. 未使用的导入 [代码质量]
- **位置**: 多个文件
- **问题**: 有些导入的模块未使用
- **修复建议**: 删除未使用的导入

### 17. 硬编码的魔术数字 [代码质量]
- **位置**: `src/routes/chart.js:141`
- **问题**: 
```javascript
const limitedData = aggregatedData.slice(0, 100);  // 硬编码100
```
- **修复建议**: 提取为常量

### 18. 缺少 API 文档 [文档]
- **位置**: 项目根目录
- **问题**: 没有 API 文档（如 Swagger/OpenAPI）
- **修复建议**: 添加 Swagger 文档或使用 JSDoc 生成

### 19. 测试覆盖率不足 [质量保障]
- **位置**: `tests/`
- **问题**: 
  - 单元测试230个，但主要路由缺少集成测试
  - E2E测试覆盖率低
  - 没有性能测试
- **修复建议**: 提高测试覆盖率至80%以上

### 20. 前端缺少 Loading 状态 [UX]
- **位置**: `public/views/*.html`
- **问题**: 部分异步操作没有 Loading 提示
- **修复建议**: 统一添加 Loading 状态管理

### 21. 内存泄漏风险 [性能]
- **位置**: `public/js/gridManager.js`, 其他组件
- **问题**: 事件监听器和定时器可能没有正确清理
- **修复建议**: 在页面卸载时清理所有订阅和定时器

### 22. 缺少输入转义 [安全]
- **位置**: `public/views/*.html`
- **问题**: 用户输入直接显示，没有 HTML 转义
- **修复建议**: 实现统一的输入转义函数

### 23. 控制台日志残留 [代码质量]
- **位置**: 多个前端文件
- **问题**: 生产代码中有 console.log
- **统计**: 至少11处 console 语句
- **修复建议**: 使用日志库，生产环境禁用 console

---

## P2 级别问题 (中)

### 24. README 文档信息不完整 [文档]
- **位置**: `README.md`
- **问题**: 只有175行，缺少详细的开发、部署说明
- **修复建议**: 补充完整文档

### 25. 环境变量配置分散 [配置]
- **位置**: 多处硬编码端口和配置
- **问题**: 配置分散在代码各处
- **修复建议**: 统一使用 `.env` 文件和 config 模块

### 26. 路由数量过多且未分组 [架构]
- **位置**: `src/routes/`
- **问题**: 83个路由分布在多个文件中，部分路由文件过大
- **修复建议**: 按业务领域分组，使用版本控制

### 27. 缺少依赖版本锁定 [构建]
- **位置**: `package.json`
- **问题**: 依赖版本使用 `^` 可能导致版本不一致
- **修复建议**: 使用精确版本或 `package-lock.json`

### 28. 常量定义分散 [代码质量]
- **位置**: `src/constants/`
- **问题**: 部分常量在代码中硬编码，如阶段名称、基地名称
- **修复建议**: 所有常量集中到 constants 目录

### 29. 缺少错误监控 [运维]
- **位置**: 全局
- **问题**: 没有集成错误监控工具（如 Sentry）
- **修复建议**: 添加错误监控和告警

### 30. 缺少请求限流 [安全]
- **位置**: API 路由
- **问题**: 没有请求频率限制
- **修复建议**: 添加 express-rate-limit

### 31. 代码注释不足 [文档]
- **位置**: 多个服务文件
- **问题**: 复杂业务逻辑缺少注释
- **修复建议**: 为公共函数添加 JSDoc 注释

### 32. 缺少健康检查端点 [运维]
- **位置**: 全局
- **问题**: 没有 `/health` 端点用于监控
- **修复建议**: 添加健康检查端点

### 33. 文件命名不一致 [代码规范]
- **位置**: `src/middleware/`
- **问题**: `error.js` 和 `errorHandler.js` 命名不一致
- **修复建议**: 统一命名规范

### 34. 前端代码重复 [代码质量]
- **位置**: `public/js/weekly-report/` 和 `public/js/`
- **问题**: 有重复的工具函数
- **修复建议**: 提取公共模块

### 35. 数据库迁移未完整执行 [数据库]
- **位置**: `src/migrations/`
- **问题**: JSON 到 SQLite 的迁移未完成
- **修复建议**: 完成迁移并移除 JSON 存储

---

## 修复优先级建议

### 立即修复 (本周)
1. **P0-1**: 为统计路由添加鉴权
2. **P0-2**: 修复 innerHTML XSS 漏洞
3. **P0-4**: JWT Token 存储安全改进
4. **P0-5**: 添加文件上传限制

### 短期修复 (本月)
5. **P1-9**: 添加请求参数验证
6. **P1-10**: 统一 API 响应格式
7. **P1-11**: 实现完整分页
8. **P1-15**: 添加数据库索引
9. **P0-6**: 合并错误处理中间件

### 中期改进 (下月)
10. **P0-3**: 完成 SQLite 迁移
11. **P1-14**: 消除重复代码
12. **P1-19**: 提高测试覆盖率
13. **P1-18**: 添加 API 文档

---

## 附录: 检查方法说明

本次检查使用以下方法:
- 静态代码分析 (PowerShell + Select-String)
- 代码模式匹配 (正则表达式)
- 文件结构分析
- 依赖关系分析
- 配置文件审查

## 附录: 关键文件清单

### 需要优先审查的文件
- `src/routes/stats.js` - 缺少鉴权
- `src/routes/auth.js` - 安全问题
- `public/js/api.js` - Token 存储
- `public/views/import.html` - XSS 风险
- `src/middleware/error.js` - 错误处理
- `src/config/stageConfig.js` - 代码质量

---

**报告生成时间**: 2026-04-09  
**建议复查周期**: 每两周
