# 产能规划系统开发指南

> 本文件为 Claude Code 项目级配置，开发时自动生效
> 项目: 产能规划与人力匹配看板系统
> 版本: v2.0.0

---

## 自动加载 Skills

开发时自动激活以下 skills：

```
/skill:system-architect     # 系统架构设计、任务分解
/skill:backend-engineer     # Node.js + Express + SQLite
/skill:ui-designer          # React + Tailwind + ECharts
/skill:qa-engineer          # Jest + Playwright 测试
```

---

## 项目架构速览

```
数据层 (SQLite) → API层 (Express) → 状态层 (Zustand) → 展示层 (React/ECharts)
     ↓                  ↓                  ↓                  ↓
  projects表      /api/chart       useDashboardStore    DashboardGrid
  manpower表      /api/datasets    useDatasetStore      ChartRenderer
```

---

## 数据流规范

### API 响应格式
```typescript
// 统一响应结构
{
  success: boolean,      // 业务成功标志
  data: any,             // 响应数据
  error?: string         // 错误信息（仅失败时）
}
```

### 图表数据聚合
```
原始数据 → 分组(dimension) → 聚合(measure) → 图表渲染
```

关键文件: `src/routes/chart.js` - `aggregateData()` 函数

---

## 代码规范

### 基础规范
- **注释**: 中文注释，英文代码
- **缩进**: 4空格
- **引号**: 单引号
- **分号**: 使用分号结尾

### 文件组织
```
src/
├── routes/           # API 路由
│   ├── chart.js      # 图表数据聚合
│   ├── datasets.js   # 数据集管理
│   └── projects.js   # 项目数据
├── models/           # 数据模型
│   └── database.js   # SQLite 操作
└── middleware/       # 中间件
```

### 命名约定
- 路由文件: `camelCase.js`
- React组件: `PascalCase.jsx`
- 工具函数: `camelCase.js`
- 常量: `UPPER_SNAKE_CASE`

### 错误处理
```javascript
// 使用 asyncHandler 包装异步路由
const { asyncHandler } = require('../middleware/error');

router.get('/api/example', asyncHandler(async (req, res) => {
  const data = await fetchData();
  res.json({ success: true, data });
}));
```

---

## 常用开发任务

### 添加新图表类型
1. 在 `CHART_TYPES` 中添加定义
2. 在 `ChartRenderer` 中实现渲染逻辑
3. 更新图表配置面板选项

### 添加新数据集
1. 后端: 在 `chart.js` 中添加数据源路由
2. 前端: 在 `DatasetManager` 中注册数据集
3. 字段: 调用 `/api/datasets/:id/fields` 自动发现

### 调试数据流
```javascript
// 1. 检查原始数据
console.log('Raw:', rawData);

// 2. 检查分组结果
console.log('Groups:', groups);

// 3. 检查聚合结果
console.log('Result:', result);
```

---

## 性能优化

### 数据层面
- 限制返回数量: `aggregatedData.slice(0, 100)`
- 使用索引加速查询
- 避免 N+1 查询问题

### 前端层面
- 使用 React.memo 优化渲染
- 大数据集使用虚拟滚动
- ECharts 设置 `animation: false`（数据量大时）

---

## 测试策略

### 单元测试
```bash
npm test
```

### E2E 测试
```bash
cd client
npx playwright test
```

### 手动测试检查清单
- [ ] 数据集字段自动发现
- [ ] 图表维度/度量选择
- [ ] 图表正确渲染
- [ ] 布局拖拽/调整大小
- [ ] 视图保存/加载

---

## 部署检查

### 发布前必检
```bash
# 1. 构建前端
cd client && npm run build

# 2. 运行测试
npm test

# 3. 检查端口
# 确保 3004 (后端) 和 5173 (开发) 可用

# 4. 验证数据
# 检查 db.json 和 app.db 是否存在
```

---

## 参考文档

- 数据流详细说明: `docs/DATA_FLOW.md`
- 系统架构设计: 见 AGENTS.md
- API 文档: 各路由文件头部注释

---

## 快速命令

```bash
# 启动开发
npm start          # 后端
npm run client     # 前端

# 构建
npm run build      # 前端生产构建

# 测试
npm test           # 单元测试
```

---

**提示**: 使用 `/help` 查看可用命令，使用 `/skill:name` 手动触发特定技能
