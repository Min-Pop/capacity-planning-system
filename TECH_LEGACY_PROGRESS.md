# 技术遗产重构进度管理

> **开发原则**: 不管有没有上下文都可以持续开发  
> **目标**: 模块化、可测试、可维护的代码架构  
> **约束**: 每个文件 < 150 行

---

## 📊 总体进度

| 模块 | 状态 | 测试 | 文件数 | 总行数 |
|------|------|------|--------|--------|
| Constants | ✅ 完成 | 21 | 5 | 292 |
| Request | ✅ 完成 | 26 | 6 | 469 |
| Auth | ✅ 完成 | 19 | 9 | 593 |
| Stats | ✅ 完成 | 24 | 7 | 524 |
| Import | ✅ 完成 | 25 | 6 | 343 |
| Manpower | ✅ 完成 | 15 | 6 | 246 |
| Controllers | 🔄 待重构 | - | - | - |
| Frontend | 🔄 待重构 | - | - | - |

**当前测试状态**: 160 passed / 160 total

---

## ✅ 已完成

### TECH_LEGACY_02: Constants 重构
- **文件**: `src/constants/` (5个模块文件)
- **测试**: `tests/unit/constants.test.js`
- **API**: API_CONFIG, PRODUCTION_STAGES, USER_ROLES, ERROR_MESSAGES

### TECH_LEGACY_03: Request 重构  
- **文件**: `src/utils/request/` (6个模块文件)
- **测试**: `tests/unit/request.test.js`
- **API**: request, get/post/put/patch/delete, upload, interceptors

### TECH_LEGACY_04: Auth 认证模块重构
- **文件**: `src/services/auth/` (8个模块文件)
- **测试**: `tests/unit/auth.test.js`
- **API**: login, verifyToken, hashPassword, getUserById, authenticate

### TECH_LEGACY_05: Stats 统计服务重构
- **文件**: `src/services/stats/` (6个模块文件)
- **测试**: `tests/unit/statsService.test.js`
- **API**: calculateStage, calculateStats, getProjectsByStage, getLoadStats

---

## 🔄 待开发

### TECH_LEGACY_06: Import 导入服务重构
- **范围**: `src/services/importService.js`
- **预估**: 拆分为 4-5 个模块
- **功能**: Excel解析、数据验证、批量导入、进度跟踪
- **测试**: `tests/unit/importService.test.js`

### TECH_LEGACY_07: Manpower 人力服务重构
- **范围**: `src/services/manpowerService.js`
- **预估**: 拆分为 3-4 个模块
- **功能**: 人力配置、产能计算、需求预测

### TECH_LEGACY_08: Controllers 控制器重构
- **范围**: `src/controllers/` (4个文件)
- **预估**: 拆分为 6-8 个模块
- **功能**: importController, statsController, viewController, exportController

### TECH_LEGACY_09: Frontend 前端重构
- **范围**: `public/js/dashboard.js`
- **预估**: 拆分为 5-6 个模块
- **功能**: 图表渲染、数据绑定、事件处理、API调用

### TECH_LEGACY_10: Database 数据库层重构
- **范围**: `src/models/database.js`
- **预估**: 拆分为 4-5 个模块
- **功能**: 用户操作、项目操作、视图操作、通用CRUD

---

## 🚀 快速开发指南

### 1. 开始新模块
```bash
# 1. 创建技术遗产文档
echo "# TECH_LEGACY_XX: XXX 重构" > TECH_LEGACY_XX_XXX.md

# 2. 分析当前文件大小
wc -l src/services/xxxService.js

# 3. 运行当前测试
npm test -- --testPathPatterns=xxx.test.js

# 4. 创建模块目录
mkdir -p src/services/xxx
```

### 2. TDD 开发流程
```
红阶段: 编写/更新测试用例 → 运行测试 → 确认失败
绿阶段: 实现最小功能代码 → 运行测试 → 确认通过  
重构阶段: 优化代码结构 → 确保文件<150行 → 运行测试
```

### 3. 文件拆分原则
- **core.js**: 核心算法逻辑
- **helpers.js**: 辅助工具函数
- **validators.js**: 数据验证
- **index.js**: Barrel 统一导出
- **兼容性层**: 原文件保持向后兼容

### 4. 测试约束清单
- [ ] 模块结构测试 (文件存在)
- [ ] 导出内容测试 (函数导出)
- [ ] 功能逻辑测试 (业务正确性)
- [ ] 文件大小测试 (<150行)
- [ ] 兼容性测试 (旧API可用)

---

## 📝 文档模板

新建技术遗产文档时使用:

```markdown
# 技术遗产 #XX: XXX 重构 (TDD)

## 重构时间
YYYY-MM-DD

## 重构范围
- src/xxx/xxx.js (XXX行) → 拆分为N个模块

## TDD 过程

### 红阶段
- 编写N个测试用例
- 全部失败

### 绿阶段
- 实现N个模块文件
- 所有测试通过

### 重构阶段
- 删除旧代码
- 新文件全部<150行

## 新文件结构
```
src/xxx/
├── module1.js      (XX行)  - 功能1
├── module2.js      (XX行)  - 功能2
└── index.js        (XX行)  - Barrel导出
```

## 关键 API
...功能说明...

## 测试覆盖
...测试清单...

## 测试状态
```bash
npm test
# XXX: N passed
# Total: XXX passed
```
```

---

## 🔧 工具命令

```bash
# 运行所有测试
npm test

# 运行特定模块测试
npm test -- --testPathPatterns=xxx.test.js

# 检查文件行数
for f in src/services/xxx/*.js; do echo "$f: $(wc -l < $f)"; done

# 重置数据库
Remove-Item -Path data/db.json

# 启动服务
npm start
```

---

## 📈 重构统计

| 日期 | 模块 | 文件数 | 测试数 | 状态 |
|------|------|--------|--------|------|
| 2026-03-23 | Constants | 5 | 21 | ✅ |
| 2026-03-23 | Request | 6 | 26 | ✅ |
| 2026-03-23 | Auth | 9 | 19 | ✅ |
| 2026-03-23 | Stats | 7 | 24 | ✅ |
| 2026-03-23 | Import | 6 | 25 | ✅ |
| 2026-03-23 | Manpower | 6 | 15 | ✅ |

---

**最后更新**: 2026-03-23  
**下一任务**: TECH_LEGACY_06_IMPORT
