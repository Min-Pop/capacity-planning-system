# AGENTS.md - 产能规划与人力匹配看板系统

> **本文档面向 AI 编程助手**，用于快速理解项目结构、技术栈和开发规范。
>
> **项目版本**: v2.1.0
> **最后更新**: 2026-04-21（Dashboard 减法重构：取消灵活图表配置，改为4个固定视图 + 独立筛选驱动）
> **主要语言**: 中文（zh-CN）
>
> **重要**: `d:\cnProject\project\` 是应用代码的唯一有效根目录。外层 `d:\cnProject\` 为工作区（存放截图、文档、归档、脚本等），不要直接修改外层根目录下的 `AGENTS.md` 来指导应用开发。

---

## 一、项目概述

### 1.1 项目名称与定位
- **项目名称**: `capacity-planning-system`（产能规划与人力匹配看板系统）
- **适用对象**: 新能源装备事业部
- **核心功能**: 通过导入 WPS Excel 交付计划数据，自动计算各生产阶段人力需求，并与现有人力进行匹配分析，提供可视化的产能看板

### 1.2 技术栈

| 层级 | 技术 | 版本/说明 |
|------|------|-----------|
| 运行时 | Node.js | >= 18.0.0 |
| 后端框架 | Express | ^4.18.2 |
| 数据库 | JSON 文件 | `data/db.json`（内存缓存模式）|
| 数据库迁移 | Knex.js | ^3.0.0（已配置 SQLite，但应用未切换）|
| Excel 处理 | xlsx | ^0.18.5 |
| 日期处理 | moment | ^2.29.4 |
| 文件上传 | express-fileupload / multer | ^1.4.3 / ^1.4.5-lts.1 |
| 认证 | JWT | jsonwebtoken ^9.0.3 + bcrypt ^5.1.1 / bcryptjs ^3.0.3 |
| 前端框架 | React | ^18.2.0 |
| 构建工具 | Vite | ^5.0.0 |
| 样式 | Tailwind CSS | ^3.3.0 + clsx + tailwind-merge |
| 图表库 | ECharts | ^5.4.3 |
| 状态管理 | Zustand | ^4.4.0（含 persist 中间件）|
| 路由 | React Router | ^6.20.0 |
| 布局 | react-grid-layout | ^2.2.3 |
| HTTP 客户端 | Axios | ^1.6.0 |
| API 文档 | Swagger | swagger-jsdoc ^6.2.8 + swagger-ui-express ^5.0.1 |
| 单元/集成测试 | Jest + Supertest | ^29.7.0 + ^6.3.4 |
| E2E 测试 | Playwright | ^1.59.1（配置为 Microsoft Edge）|
| 进程管理 | concurrently | ^8.2.0 |

### 1.3 核心概念
- **生产阶段**: 设计(design) → 采购(purchase) → 发料(material) → 机装(machine_install) → 电装(elec_install) → 调试(debug) → 出货(ship)
- **人力系数**: 每台设备在某阶段所需的人力（人/台），存储在 `db.json` 的 `coefficients` 中，键格式为 `stageId:manpowerTypeId`
- **人力类型**: 研发机械人力、研发电气人力、机装人力、电装人力、调试人力，存储在 `db.json` 的 `manpowerTypes` 中
- **人力缺口**: 需求人力 - 现有人力（负数表示缺口）
- **产能利用率**: 人力需求 / 现有人力 × 100%
- **周次标记**: 数据按周次管理（格式：`YYYY-Www`，如 `2026-W13`）

---

## 二、项目结构

### 2.1 后端目录结构 (`project/src/`)

```
src/
├── app.js                    # Express 应用入口，中间件挂载、路由聚合、静态文件服务
├── config/
│   ├── stageConfig.js        # 生产阶段配置与人力计算规则
│   └── swagger.js            # Swagger/OpenAPI 文档配置
├── constants/                # 业务常量定义
│   ├── api.js                # API 路径、分页默认值
│   ├── business.js           # 生产阶段、基地、角色、图表类型、导出模板
│   ├── index.js              # 常量统一导出
│   ├── messages.js           # 用户提示消息文本
│   └── system.js             # 系统级常量
├── controllers/              # 控制器层（较薄，大部分逻辑在 services）
│   ├── importController.js
│   ├── statsController.js
│   └── viewController.js
├── middleware/               # Express 中间件
│   ├── auth.js               # JWT 认证与权限校验
│   ├── error.js              # 旧版错误处理（保留兼容）
│   ├── errorHandler.js       # asyncHandler + 全局错误处理 + 404 处理
│   ├── logger.js             # 简单日志中间件
│   ├── monitoring.js         # 性能监控与健康检查
│   ├── security.js           # 安全响应头、速率限制
│   └── validator.js          # 通用请求参数校验
├── migrations/               # Knex.js 迁移脚本（SQLite 预备）
│   ├── 001_create_users_table.js
│   ├── 002_create_machine_types_table.js
│   ├── 003_create_projects_table.js
│   ├── 004_create_manpower_config_table.js
│   ├── 005_create_views_table.js
│   ├── 006_create_weekly_versions_table.js
│   └── 007_create_weekly_reports_table.js
├── models/
│   ├── database.js           # JSON 数据库读写（当前唯一数据源）
│   └── database-sqlite.js    # SQLite 封装（预备，未被 app.js 引用）
├── routes/                   # API 路由模块（每个文件对应一个子路由）
│   ├── api.js                # 路由总入口，聚合并挂载所有子路由
│   ├── api-week-import.js    # 周数据导入路由
│   ├── auth.js               # 登录/登出/用户信息/用户管理
│   ├── chart.js              # 图表配置管理
│   ├── dashboard.js          # 仪表盘数据聚合
│   ├── datasets.js           # 数据集配置与管理
│   ├── export.js             # Excel/PPT 导出
│   ├── export-ppt.js         # PPT 导出（独立子路由）
│   ├── import.js             # 导入记录管理
│   ├── machineTemplates.js   # 机型模板
│   ├── machineTypes.js       # 机型管理
│   ├── manpower.js           # 人力配置
│   ├── projects.js           # 项目 CRUD
│   ├── space.js              # 厂房空间分析路由（1-12月容量/需求/利用率）
│   ├── stageConfig.js        # 阶段配置 REST API
│   ├── stageManpower.js      # 阶段人力映射与系数
│   ├── stats.js              # 统计查询
│   ├── upload.js             # 标准格式 Excel 上传/解析/导入
│   ├── upload-real.js        # 实际格式（"每周二"文件）上传/解析/导入
│   ├── views.js              # 看板视图配置
│   └── weeklyReport.js       # 周报生成与对比
├── services/                 # 业务逻辑层（按领域分子目录）
│   ├── auth/                 # 登录、JWT、密码、用户管理
│   ├── dashboard/            # 延迟风险、预测、概览、阶段统计
│   ├── export/               # Excel 生成、PPT 生成
│   ├── import/               # 导入分析、清洗、校验、模板
│   ├── machineType/          # 机型 CRUD、匹配、统计、模板
│   ├── manpower/             # 人力分析、汇总、批量操作
│   ├── space/                # 厂房空间分析（1-12月需求/容量/利用率）
│   ├── stageManpower/        # 阶段人力计算、配置、项目系数
│   ├── stats/                # 统计计算、项目、阶段、负载
│   ├── view/                 # 视图 CRUD、默认视图
│   └── weeklyReport/         # 周报生成、查询、对比
├── types/
│   └── index.ts              # TypeScript 类型定义
└── utils/                    # 工具函数
    ├── baseUtils.js
    ├── calculator.js         # 人力/产能计算器
    ├── dateUtils.js          # 日期、周次处理
    ├── excel.js              # Excel 标准解析
    ├── excel-real.js         # Excel 实际格式解析
    ├── excelParser.js        # 通用 Excel 解析器
    ├── fileUtils.js          # 文件路径、下载辅助
    ├── logger.js             # 极简日志
    ├── response.js           # 统一 API 响应格式（success / error / paginated）
    └── request/              # 请求工具
```

### 2.2 前端目录结构 (`project/client/src/`)

```
client/src/
├── assets/                   # 静态资源（hero.png 等）
├── components/
│   ├── charts/
│   │   └── EChart.jsx        # ECharts 通用封装组件
│   ├── layout/
│   │   ├── Header.jsx        # 顶部导航栏
│   │   └── Layout.jsx        # 侧边栏 + 内容区布局
│   └── ui/
│       ├── Card.jsx          # 通用卡片组件
│       └── __tests__/
│           └── Card.test.jsx
├── pages/                    # 页面级组件
│   ├── Dashboard/
│   │   ├── Dashboard.jsx     # 仪表盘主页面（路由 `/`）
│   │   ├── charts/
│   │   │   ├── KPICards.jsx
│   │   │   └── StagePieChart.jsx
│   │   ├── components/
│   │   │   ├── ChartBuilder.jsx
│   │   │   ├── ChartCard.jsx
│   │   │   ├── ChartDataDetail.jsx  # 图表数据明细面板（维度/度量/计算逻辑/聚合数据表格）
│   │   │   ├── ChartRenderer.jsx
│   │   │   ├── ChartRendererDebug.jsx
│   │   │   ├── DashboardGrid.jsx
│   │   │   ├── FilterBar.jsx
│   │   │   ├── SpaceAnalysisTables.jsx  # 厂房空间分析表格（经营总览-1-12月设备数/需求/利用率）
│   │   │   ├── ChartConfigPanel/    # 图表配置面板
│   │   │   └── DatasetConfig/       # 数据集配置面板
│   │   ├── hooks/
│   │   │   ├── useChartLinkage.jsx
│   │   │   └── useDashboardData.js
│   │   └── pages/
│   │       └── DatasetManager.jsx
│   ├── DeliveryPlan.jsx      # 交付计划页面（路由 `/delivery-plan`）
│   ├── Import.jsx            # 数据导入页面（路由 `/import`）
│   ├── Login.jsx             # 登录页面（路由 `/login`）
│   ├── MachineTypes.jsx      # 机型管理页面（路由 `/machine-types`）
│   ├── Manpower.jsx          # 人力配置页面（路由 `/manpower`）
│   ├── Projects.jsx          # 项目管理页面（路由 `/projects`）
│   └── WeeklyReport.jsx      # 周报对比页面（路由 `/weekly-report`）
├── stores/                   # Zustand 全局状态
│   ├── auth.js               # 认证状态（持久化到 localStorage）
│   ├── dashboard.js          # 仪表盘视图、过滤器、数据集状态
│   └── __tests__/
│       └── auth.test.js
├── App.jsx                   # 路由定义与受保护路由封装
├── index.css                 # 全局样式（含 Tailwind 指令）
└── main.jsx                  # React 渲染入口
```

### 2.3 其他关键目录

```
project/
├── data/
│   └── db.json               # JSON 数据库（内存缓存 + 文件持久化）
├── public/
│   ├── css/                  # 遗留样式（旧版兼容）
│   ├── js/                   # 遗留脚本
│   ├── views/                # 旧版 HTML 视图（已弃用，仅兼容保留）
│   └── dist/                 # React 构建产物（Vite 输出目录）
├── tests/
│   ├── e2e/                  # Playwright E2E 测试
│   ├── fixtures/             # 测试用 Excel、JSON 数据
│   ├── integration/          # Supertest 集成测试
│   ├── unit/                 # Jest 单元测试
│   ├── runTests.js           # 测试运行器脚本
│   └── setup.js              # 测试环境初始化
├── scripts/                  # 运维与诊断脚本
│   ├── migrate-to-sqlite.js  # JSON 到 SQLite 迁移脚本
│   ├── setup-sqlite.js       # SQLite 初始化
│   ├── backup.bat            # 数据备份批处理
│   ├── diagnose-excel.js     # Excel 诊断
│   └── ...
├── docs/                     # 项目文档
│   └── dev-specs/            # 开发规格文档
├── knexfile.js               # Knex.js 配置（SQLite）
├── jest.config.js            # Jest 配置
├── playwright.config.js      # Playwright 配置（Microsoft Edge）
└── .env                      # 环境变量（无 .env.example，需手动创建）
```

---

## 三、构建与运行

### 3.1 环境要求
- **Node.js**: >= 18.0.0
- **npm**: >= 9.0.0
- **操作系统**: Windows 10/11（Playwright 硬编码了 Edge 路径 `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`）

### 3.2 安装依赖

```bash
# 进入项目目录
cd project

# 安装后端依赖
npm install

# 安装前端依赖
cd client && npm install
```

### 3.3 启动命令

```bash
# 开发模式 - 同时启动后端(3004) + 前端开发服务器(5173)
npm run dev

# 仅启动后端服务
npm start
# 或
npm run server

# 仅启动前端开发服务器
cd client && npm run dev

# 构建前端（输出到 public/dist，用于生产）
cd client && npm run build

# 构建后预览
cd client && npm run preview
```

### 3.4 访问地址
- **主应用**: http://localhost:3004
- **API 健康检查**: http://localhost:3004/health
- **API 文档**: http://localhost:3004/api-docs
- **前端开发服务器**: http://localhost:5173（代理 `/api` 到 3004）

---

## 四、数据库说明

### 4.1 当前架构（JSON 文件）

数据存储在 `data/db.json`，应用启动时加载到内存，写操作时通过 `safeWriteFileSync`（含 PowerShell 回退机制）持久化到磁盘。

当前集合：

```json
{
  "projects": [],          // 项目交付计划
  "weeklyVersions": [],    // 周次版本记录
  "views": [],             // 看板视图配置
  "users": [],             // 用户数据（含 bcrypt hash）
  "machineTypes": [],      // 机型配置
  "manpowerConfig": [],    // 人力配置
  "stageConfig": [],       // 阶段配置
  "weeklyReports": [],     // 周报表
  "stageDefinitions": [],  // 阶段定义（设计/采购/机装/电装/调试/出货）
  "manpowerTypes": [],     // 人力类型定义
  "stageManpowerMap": {},  // 阶段 ↔ 人力类型映射
  "coefficients": {},      // 阶段+人力类型的人力系数
  "purchaseCapacityConfig": {}, // 采购产能配置
  "spaceConfig": []        // 厂房空间配置（base、spacePerUnit、monthlyCapacity、year）
}
```

### 4.2 默认用户账号

所有默认账号使用相同的 bcrypt hash（测试代码中常用密码 `123456`）：

| 用户名 | 角色 | 说明 |
|--------|------|------|
| `admin-001` | admin | 系统管理员 |
| `admin` | admin | 系统管理员2 |
| `manager` | manager | 部门经理 |
| `user` | user | 普通用户 |

> 若 hash 格式与 bcrypt 不一致，可通过 `src/services/auth/password.js` 重新生成。

### 4.3 数据库操作 API

主要 API 在 `src/models/database.js`，核心方法包括：

```javascript
// 项目操作
getAllProjects() / getProjectById(id) / createProject(project)
batchCreateProjects(projects) / updateProject(id, updates) / deleteProject(id)
getProjectsByWeek(weekNumber) / deleteProjectsByWeek(weekNumber)

// 用户操作
getAllUsers() / getUserByUsername(username) / createUser(user)

// 机型操作
getAllMachineTypes() / getMachineTypeById(id) / createMachineType(machineType)

// 通用读写
readDB() / writeDB(data) / safeWriteFileSync(path, data)
```

### 4.4 SQLite 迁移状态

- `knexfile.js` 已配置 SQLite3 连接（`data/app.db`）
- `src/migrations/` 包含 7 张表的迁移脚本
- `scripts/migrate-to-sqlite.js` 提供 JSON → SQLite 数据迁移
- **但**: `app.js` 仍引用 `src/models/database.js`（JSON 模式），SQLite 尚未切换上线

---

## 五、API 路由说明

### 5.1 路由清单

| 路由文件 | 挂载路径 | 说明 |
|---------|---------|------|
| `api.js` | `/api` | 路由聚合入口，含 `/health`、`/test` |
| `auth.js` | `/api/auth` | 登录/登出/当前用户/用户列表 |
| `upload.js` | `/api/upload` | 标准格式 Excel 上传、分析、确认导入 |
| `upload-real.js` | `/api/upload-real` | **实际格式**（"每周二"文件）上传导入 |
| `import.js` | `/api/import` | 导入历史与记录管理 |
| `export.js` | `/api/export` | Excel/PPT 导出 |
| `stats.js` | `/api/stats` | 统计查询 |
| `chart.js` | `/api/chart` | 图表配置 |
| `datasets.js` | `/api/datasets` | 数据集配置 |
| `manpower.js` | `/api/manpower` | 人力配置 |
| `stageManpower.js` | `/api/stage-manpower` | 阶段人力映射与系数 |
| `machineTypes.js` | `/api/machine-types` | 机型管理 |
| `projects.js` | `/api/projects` | 项目数据 |
| `dashboard.js` | `/api/dashboard` | 仪表盘聚合数据 |
| `weeklyReport.js` | `/api/weekly-report` | 周报生成与对比 |
| `views.js` | `/api/views` | 视图配置 |
| `api-week-import.js` | `/api/week-data` | 周数据导入 |

### 5.2 关键 API 端点

**认证**
- `POST /api/auth/login` - 用户登录（返回 JWT）
- `POST /api/auth/logout` - 用户登出
- `GET /api/auth/me` - 获取当前用户信息
- `GET /api/auth/users` - 获取用户列表（需管理员权限）

**实际文件格式导入**
- `POST /api/upload-real/analyze-real` - 分析文件，返回工作表列表与数据预览
- `POST /api/upload-real/confirm-real` - 确认导入（自动去重、自动清理旧数据）
- `GET /api/upload-real/template` - 下载导入模板
- `GET /api/upload-real/history` - 获取导入历史
- `POST /api/upload-real/clear-by-week` - 清空指定周次数据

**厂房空间分析**
- `GET /api/space/analysis` - 获取厂房空间分析（1-12月设备数/需求空间/利用率）
- `GET /api/space/config` - 获取厂房空间配置
- `POST /api/space/config` - 保存/更新厂房空间配置（支持按月容量 `monthlyCapacity`）

**统计查询**
- `GET /api/stats/phase` - 获取阶段统计
- `GET /api/stats/summary` - 获取汇总统计
- `GET /api/projects` - 获取项目列表（支持按周次过滤）

**人力配置**
- `GET /api/manpower-config` - 获取人力配置
- `POST /api/manpower-config` - 创建人力配置
- `PUT /api/manpower-config/:id` - 更新配置

---

## 六、前端架构

### 6.1 技术栈
- **框架**: React 18 + Vite
- **路由**: React Router v6（BrowserRouter）
- **状态管理**: Zustand + persist 中间件（localStorage）
- **样式**: Tailwind CSS + 自定义 `index.css`
- **图表**: ECharts（通过 `EChart.jsx` 封装）
- **布局**: react-grid-layout（仪表盘拖拽布局）
- **HTTP 客户端**: Axios（BaseURL 默认 `http://localhost:3004/api`）

### 6.2 路由结构

```
/login               # 登录页面（公开）
/                    # 仪表盘（默认页，受保护）
/projects            # 项目管理
/import              # 数据导入
/machine-types       # 机型管理
/weekly-report       # 周报对比
/delivery-plan       # 交付计划
/manpower            # 人力配置
*                    # 兜底重定向到 /
```

### 6.3 状态管理（Zustand）

**认证状态** (`stores/auth.js`):
- 持久化字段: `user`, `token`, `isAuthenticated`
- 登录后自动设置 Axios `Authorization: Bearer <token>`
- `hasHydrated` 用于防止初始渲染时的路由闪烁

**仪表盘状态** (`stores/dashboard.js`):
- 管理当前视图、过滤器、数据集、图表联动

### 6.4 Vite 配置

```javascript
// client/vite.config.js
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: '../public/dist',
    sourcemap: true,
    emptyOutDir: true,
    commonjsOptions: { transformMixedEsModules: true },
    rollupOptions: {
      output: {
        manualChunks: { echarts: ['echarts'] }  // ECharts 单独打包，避免 tree-shaking
      }
    }
  },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:3004', changeOrigin: true },
    },
  },
});
```

---

## 七、Excel 导入功能详解

### 7.1 支持文件格式

**主要文件**: `每周二：更新各项目内（外）交付计划.xlsx`

**工作表结构**:
| 工作表 | 说明 | 数据量 |
|--------|------|--------|
| `对内交付计划汇总` | 国内项目交付计划 | ~1000 行 |
| `对（外）交付计划汇总` | 国外项目交付计划 | ~400 行 |
| `维护主计划` | 设备维护计划 | ~1500 行 |
| `阶段统计表` | 阶段统计汇总 | ~30 行 |

### 7.2 字段映射（对内/对外交付计划）

| Excel 列 | 数据库字段 | 说明 |
|----------|-----------|------|
| 合同名称 / 合同号 | `contract_no` | 合同号含 `DX` 为有效合同，否则为未下单 |
| 工序名称 | `process_name` | 设备类型（如"顶盖焊接机"）|
| 区域/拉线 | `region` | 客户的区域拉线标识（如 L1、BJ1-L2-A），用于区分设备 |
| 工序名称 | `process_name` | 设备类型（如"顶盖焊接机"）|
| 机装开始时间 | `machine_install_start` | 机械装配开始 |
| 机装完成时间 | `machine_install_end` | 机械装配完成 |
| 电装开始时间 | `elec_install_start` | 电气装配开始 |
| 电装完成时间 | `elec_install_end` | 电气装配完成 |
| 调试完成时间 | `debug_end` | 调试完成 |
| 计划发货时间 | `ship_plan_date` | 计划发货日期 |
| 装配基地 | `base` | 装配基地（惠州8仓/惠州11仓/惠州12仓/溧阳/外包）|

### 7.3 导入特性

- **智能去重**: 基于 `customer + region + process_name + batch` 去重（有 DX 合同时含 contract_no）
- **自动清理**: 导入同一周次数据时，自动删除该周次的旧数据
- **工作表选择**: 用户可选择导入对内/对外/维护主计划/阶段统计表（可多选）
- **数据预览**: 分析后显示前 5 条数据预览
- **两种上传接口**: `/api/upload`（标准格式）和 `/api/upload-real`（实际格式）

### 7.4 导入流程

```
1. 选择周次 (YYYY-Www)
      ↓
2. 上传 Excel 文件
      ↓
3. 分析文件 → 识别工作表 → 统计项目数
      ↓
4. 选择要导入的工作表（可多选）
      ↓
5. 预览数据
      ↓
6. 确认导入 → 自动去重（保留原始 process_name，读取机型简称到 machine_type）→ 写入数据库
      ↓
7. 生成导入历史记录
```

---

## 八、代码规范

### 8.1 编码规范
- **语言**: 中文注释，英文代码
- **引号**: 单引号用于字符串（JavaScript）
- **缩进**: 4 空格
- **分号**: 使用分号结尾
- **文件命名**: 后端使用 camelCase（如 `upload-real.js`），前端组件使用 PascalCase（如 `Dashboard.jsx`）

### 8.2 文件组织
- 路由文件: `src/routes/*.js`
- 业务逻辑: `src/services/**/*.js`
- 工具函数: `src/utils/*.js`
- React 组件: `client/src/components/**/*.jsx`
- React 页面: `client/src/pages/**/*.jsx`

### 8.3 错误处理

后端使用 `asyncHandler` 包装异步路由：

```javascript
const { asyncHandler } = require('../middleware/errorHandler');

router.get('/api/example', asyncHandler(async (req, res) => {
    // 异步操作
    res.json({ data });
}));
```

响应格式统一（`src/utils/response.js`）：

```javascript
const { success, error } = require('../utils/response');

// 成功响应
success(res, data, '操作成功');

// 错误响应
error(res, '错误信息', 400);

// 分页响应
paginated(res, items, total, page, limit);
```

### 8.4 React 规范

```jsx
// 函数式组件 + Hooks
function DashboardCard({ title, children }) {
  const [isExpanded, setIsExpanded] = useState(false);
  return (
    <div className="card">
      <h3>{title}</h3>
      {children}
    </div>
  );
}

// 使用 Zustand Store
import { useAuthStore } from '../stores/auth';

function Login() {
  const { login, isAuthenticated } = useAuthStore();
  // ...
}
```

---

## 九、测试说明

### 9.1 测试框架
- **单元测试**: Jest（Node 环境）
- **集成测试**: Supertest + Jest
- **E2E 测试**: Playwright（Microsoft Edge）

### 9.2 测试目录结构

```
tests/
├── e2e/                    # Playwright E2E 测试
│   ├── complete-ui-test.spec.js
│   ├── dashboard.spec.js
│   ├── full-system-test.js
│   └── login-flow.test.js
├── fixtures/               # 测试数据
│   ├── sample-excel.xlsx
│   ├── sample-projects.json
│   └── 每周二：更新各项目内（外）交付计划*.xlsx
├── integration/            # 集成测试
│   ├── api.test.js
│   ├── auth.test.js
│   ├── login-flow.test.js
│   ├── machine-types.test.js
│   ├── manpower.test.js
│   ├── projects.test.js
│   ├── upload-real.test.js
│   └── weekly-report.test.js
├── unit/                   # 单元测试
│   ├── auth.test.js
│   ├── base-utils.test.js
│   ├── constants.test.js
│   ├── database.test.js
│   ├── excel-real.test.js
│   ├── excelParser.test.js
│   ├── importService.test.js
│   ├── jwt.test.js
│   ├── manpower.test.js
│   ├── password.test.js
│   ├── request.test.js
│   └── statsService.test.js
├── runTests.js             # 测试运行器
└── setup.js                # 测试环境初始化
```

### 9.3 Jest 配置

```javascript
// jest.config.js
module.exports = {
    testEnvironment: 'node',
    roots: ['<rootDir>/tests'],
    testMatch: ['**/*.test.js'],
    setupFiles: ['<rootDir>/jest.setup.js'],
    collectCoverageFrom: ['src/**/*.js', '!src/app.js', '!**/node_modules/**'],
    coverageThreshold: {
        global: { branches: 70, functions: 70, lines: 70, statements: 70 }
    },
    verbose: true,
    forceExit: true,
    detectOpenHandles: true
};
```

### 9.4 Playwright 配置

- **测试目录**: `tests/e2e`
- **目标浏览器**: Microsoft Edge（硬编码路径 `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`）
- **baseURL**: `http://localhost:3004`
- **超时**: 60 秒
- **并行**: 本地允许并行，CI 环境单 worker + 2 次重试
- **截图/录屏**: 仅在失败时保留

### 9.5 测试命令

```bash
# 运行所有测试（Jest）
npm test

# 运行特定测试文件
npm test -- tests/unit/services/statsService.test.js

# 覆盖率报告
npm test -- --coverage

# 监听模式
npm run test:watch

# E2E 测试（Playwright）
npx playwright test
```

### 9.6 测试要求
- 单元测试覆盖率 >= 70%（由 Jest 配置强制阈值）
- 关键 API 必须有集成测试
- 核心用户流程必须有 E2E 测试

---

## 十、安全说明

### 10.1 认证机制
- 使用 JWT (JSON Web Token) 进行身份认证
- Token 通过 `Authorization: Bearer <token>` 请求头传递
- 密码使用 bcrypt 哈希存储（`$2b$10$...` 格式）
- 前端通过 Zustand persist 将 token 保存到 localStorage

### 10.2 安全中间件
- `securityHeaders`: 安全响应头（X-Content-Type-Options、X-Frame-Options 等）
- `rateLimiter`: 请求速率限制（基于 `express-rate-limit`）
- `cors`: 跨域配置
- `authMiddleware`: JWT 校验与路由保护

### 10.3 环境变量

```env
PORT=3004                           # 服务器端口
NODE_ENV=development               # 环境模式（development/production）
DB_PATH=./data/app.db              # SQLite 数据库路径（预备）
JWT_SECRET=change-this-in-production  # JWT 签名密钥（生产环境必须修改）
```

> **重要**: `JWT_SECRET` 必须在生产环境修改，否则应用启动时会调用 `process.exit(1)` 终止。

---

## 十一、部署说明

### 11.1 开发环境部署

```bash
# 1. 进入项目目录
cd project

# 2. 安装依赖
npm run setup

# 3. 配置环境变量
# 手动创建 .env 文件，填入 PORT、NODE_ENV、JWT_SECRET

# 4. 启动开发服务器
npm run dev
```

### 11.2 生产环境部署

```bash
# 1. 安装依赖
cd project
npm install
cd client && npm install && cd ..

# 2. 构建前端
cd client && npm run build && cd ..

# 3. 设置环境变量
# 确保 .env 中 NODE_ENV=production 且 JWT_SECRET 已修改

# 4. 启动服务
npm start
```

### 11.3 目录权限
- `data/` 目录需要读写权限（JSON 数据库）
- `uploads/` 目录需要读写权限（文件上传临时存储）
- `public/dist/` 由构建过程生成，不需要手动创建

---

## 十二、开发注意事项

### 12.1 数据安全
- 定期备份 `data/db.json`
- 敏感配置使用环境变量
- 不要在代码中硬编码密码

### 12.2 性能考虑
- 数据库操作使用内存缓存（`database.js` 中的 `cache` 变量）
- 前端使用 React.memo 优化渲染（已在部分组件中使用）
- API 响应时间目标 < 1s

### 12.3 常见错误处理
- **端口被占用**: 修改 `PORT` 环境变量
- **数据库写入失败**: `database.js` 已内置 `safeWriteFileSync`，含 PowerShell 回退和临时文件重命名机制
- **数据库损坏**: 从备份恢复 `data/db.json`
- **Excel 导入失败**: 检查必需字段和文件格式，使用 `scripts/diagnose-excel.js` 诊断
- **前端构建失败**: 检查 `client/` 目录依赖是否安装，Node.js 版本是否 >= 18
- **交付风险视图图表空白**:
  1. 检查字段名是否匹配数据库（如 `process_name` 而非 `machine_type`）
  2. 检查 ECharts 是否正常打包（`vite.config.js` 需配置 `manualChunks`）
  3. 检查 `ChartRenderer` 的 `useEffect` 初始化是否因 `react-grid-layout` 异步布局导致 `ref` 为 null（已修复：延迟重试机制）
  4. 强制刷新浏览器（`Ctrl+F5`）

### 12.4 新旧代码边界
- `public/views/` 目录下的旧版 HTML 视图已弃用，**唯一有效入口**是 `public/dist/index.html`（React 构建产物）
- `public/css/` 和 `public/js/` 下的部分遗留文件可能仍被旧浏览器书签引用，修改时保持兼容

### 12.5 新增功能边界说明
- **厂房空间分析** (`SpaceAnalysisTables.jsx`):
  - 位于【经营总览】视图下方，展示 1-12 月各基地设备数量、需求空间、容量利用率
  - 设备在厂期间判定：`machine_install_start` ～ `ship_plan_date`
  - 外包设备 (`base === '外包'`) 不参与空间计算
  - 容量支持按月变化（`monthlyCapacity` 数组），适应场地借调场景
- **ECharts 打包**：使用 `manualChunks` 将 ECharts 单独打包为 `echarts-*.js`，避免 Rollup tree-shaking 移除图表组件
- **字段映射修正**：数据库中机型字段为 `process_name`（非 `machine_type`）
- **Dashboard 重构（2026-04-21 减法重构）**:
  - 取消灵活图表配置系统（删除 ChartConfigPanel、ChartBuilder、DatasetConfig、ChartDataDetail、图表联动）
  - 4个固定视图：总览 / 项目阶段 / 项目人力 / 场地负荷
  - 总览：5个阶段卡片 + 客户占比饼图 + 阶段占比饼图 + 场地组合图 + 人力组合图
  - 项目阶段：客户筛选 + 堆叠柱形图（6阶段）+ 时间间隔控制
  - 项目人力：阶段筛选 + 柱形(需求)+折线(现有) 组合图
  - 场地负荷：客户/基地筛选 + 组合图
  - 每个视图拥有独立的筛选栏，切换视图不互相影响
  - `ChartRenderer` 新增 `combo`（柱形+折线双Y轴）和 `stackBar`（堆叠柱形）类型

---

## 十三、文档索引

### 13.1 当前有效文档

| 文档 | 路径 | 说明 |
|------|------|------|
| 需求规格 | `docs/REQUIREMENTS.md` | 完整业务需求 |
| 安装指南 | `docs/SETUP.md` | 详细部署步骤 |
| Git 指南 | `docs/GIT_GUIDE.md` | 版本管理规范 |
| React 迁移 | `docs/REACT_MIGRATION.md` | React 迁移记录 |
| SQLite 迁移 | `docs/SQLITE_MIGRATION.md` | SQLite 迁移计划 |
| 统计方案 | `docs/产能规划系统统计方案.md` | 统计算法说明 |
| 图表配置 | `docs/图表配置系统说明.md` | 图表配置说明 |
| 数据集配置 | `docs/数据集配置系统说明.md` | 数据集配置说明 |

### 13.2 历史过程记录（只读参考）

以下文档记录特定时间点的状态，可能存在与当前代码不一致的情况，仅供参考：

| 文档 | 日期 | 状态说明 |
|------|------|----------|
| `PROJECT_STATUS.md` | 2026-04-03 | React 已迁移，SQLite 脚本就绪 |
| `DEPLOYMENT_REPORT.md` | 2026-04-11 | 部分声明与代码实际状态不符 |
| `TEST_REPORT.md` | 2026-04-11 | 登录凭证描述与种子数据不一致 |
| `TEST_SUMMARY.md` | 2026-04-11 | 浏览器测试受频率限制影响 |
| `BUGFIX_REPORT.md` | 2026-04-11 | React 渲染问题已修复 |
| `KIMI_CODE_AUDIT_20260402.md` | 2026-04-02 | 所提测试失败问题已修复 |

---

## 十四、AI Agent 协作规范

### 14.1 任务指令模板

任何任务分配必须包含以下要素：

```markdown
## 任务指令

### 目标
[清晰描述要实现的功能/修复的问题]

### 范围
- **包含**: [具体要实现的内容]
- **不包含**: [明确排除的内容]

### 不改什么 (保护边界)
- 不得修改现有 API 契约（除非明确授权）
- 不得破坏现有功能（保持向后兼容）
- 不得提交未测试的代码

### 执行要求
- 遵循 AGENTS.md 中的代码规范
- 使用中文注释，英文代码
- 4 空格缩进，单引号字符串
- 异步函数使用 async/await

### 验收标准
- [ ] 代码通过语法检查
- [ ] 功能按预期工作
- [ ] 无 console.log 调试代码（保留有意义的日志）
- [ ] 更新相关文档

### 测试要求
- [ ] 单元测试覆盖率 >= 70%
- [ ] 关键路径 E2E 测试通过
- [ ] 手动验证通过
```

### 14.2 质量保证

每个交付物必须通过：
- [ ] 代码审查
- [ ] 测试覆盖（>= 70%）
- [ ] 文档更新
- [ ] 手动验证

---

**文档结束**
