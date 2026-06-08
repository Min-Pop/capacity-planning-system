# 产能规划系统后端

Capacity Planning System Backend

## 项目简介

新能源装备事业部产能规划与人力匹配看板系统后端服务。

## 技术栈

- **Node.js** - 运行环境
- **Express** - Web框架
- **JSON文件存储** - 数据持久化
- **express-fileupload** - 文件上传处理
- **xlsx** - Excel解析
- **moment** - 日期处理
- **cors** - 跨域支持

## 快速开始

### 安装依赖

```bash
npm install
```

### 启动服务

```bash
# 生产环境
npm start

# 开发环境
npm run dev
```

服务将在 http://localhost:3000 启动

### 运行测试

```bash
npm test
```

## API文档

### 1. 数据导入

| 方法 | 路径 | 描述 | 权限 |
|------|------|------|------|
| POST | /api/import/analyze | 分析Excel，返回字段映射 | Manager+ |
| POST | /api/import/confirm | 确认导入，传入周次信息 | Manager+ |
| GET | /api/import/history | 获取导入历史 | 登录用户 |

### 2. 统计查询

| 方法 | 路径 | 描述 | 权限 |
|------|------|------|------|
| GET | /api/stats/phase | 阶段统计查询 | 登录用户 |
| GET | /api/stats/projects | 按阶段获取项目列表 | 登录用户 |
| GET | /api/stats/load | 负荷统计 | 登录用户 |
| GET | /api/stats/bases | 获取基地列表 | 登录用户 |

### 3. 视图管理

| 方法 | 路径 | 描述 | 权限 |
|------|------|------|------|
| GET | /api/views | 获取视图列表 | 登录用户 |
| GET | /api/views/:id | 获取单个视图 | 登录用户 |
| GET | /api/views/default | 获取默认视图 | 登录用户 |
| POST | /api/views | 创建视图 | 登录用户 |
| PUT | /api/views/:id | 更新视图 | 登录用户 |
| DELETE | /api/views/:id | 删除视图 | 登录用户 |

### 4. 用户系统

| 方法 | 路径 | 描述 | 权限 |
|------|------|------|------|
| POST | /api/auth/login | 用户登录 | 公开 |
| POST | /api/auth/import-users | 批量导入用户 | Admin |
| GET | /api/auth/users/list | 获取用户列表 | 登录用户 |
| PUT | /api/users/:id/role | 设置用户权限 | Admin |
| PUT | /api/auth/password | 修改密码 | 登录用户 |

### 5. 机型系数配置

| 方法 | 路径 | 描述 | 权限 |
|------|------|------|------|
| GET | /api/machine-types | 获取机型列表 | 登录用户 |
| GET | /api/machine-types/:id | 获取单个机型 | 登录用户 |
| POST | /api/machine-types | 创建机型 | Manager+ |
| PUT | /api/machine-types/:id | 更新机型 | Manager+ |
| DELETE | /api/machine-types/:id | 删除机型 | Manager+ |

### 6. 人力配置

| 方法 | 路径 | 描述 | 权限 |
|------|------|------|------|
| GET | /api/manpower-config | 获取人力配置 | 登录用户 |
| PUT | /api/manpower-config | 更新人力配置 | Manager+ |
| POST | /api/manpower-config/batch | 批量更新 | Manager+ |
| GET | /api/manpower-config/summary/overview | 基地人力汇总 | 登录用户 |
| GET | /api/manpower-config/analysis/load | 负荷分析 | 登录用户 |

### 7. 周报

| 方法 | 路径 | 描述 | 权限 |
|------|------|------|------|
| POST | /api/weekly-report/generate | 生成周报 | Manager+ |
| GET | /api/weekly-report | 获取周报列表 | 登录用户 |
| GET | /api/weekly-report/:id | 获取周报 | 登录用户 |
| GET | /api/weekly-report/by-week/:weekNumber | 按周次获取周报 | 登录用户 |
| POST | /api/weekly-report/compare | 对比多周数据 | 登录用户 |

## 项目结构

```
D:\WPS-Project
├── data/
│   └── db.json              # 数据库文件
├── src/
│   ├── app.js               # 入口文件
│   ├── routes/              # 路由层
│   │   ├── api.js           # 路由总览
│   │   ├── import.js        # 导入路由
│   │   ├── stats.js         # 统计路由
│   │   ├── views.js         # 视图路由
│   │   ├── auth.js          # 认证路由
│   │   ├── machineTypes.js  # 机型路由
│   │   ├── manpower.js      # 人力路由
│   │   └── weeklyReport.js  # 周报路由
│   ├── services/            # 服务层 (业务逻辑)
│   │   ├── importService.js
│   │   ├── statsService.js
│   │   ├── viewService.js
│   │   ├── authService.js
│   │   ├── machineTypeService.js
│   │   ├── manpowerService.js
│   │   └── weeklyReportService.js
│   ├── models/              # 数据层
│   │   └── database.js      # 数据库操作
│   ├── utils/               # 工具类
│   │   ├── excelParser.js   # Excel解析
│   │   └── dateUtils.js     # 日期工具
│   └── middleware/          # 中间件
│       ├── auth.js          # 认证中间件
│       └── errorHandler.js  # 错误处理
├── tests/                   # 单元测试
│   ├── dateUtils.test.js
│   ├── statsService.test.js
│   └── runTests.js
└── package.json
```

## 核心算法

### 阶段自动计算

```javascript
function calculateStage(project, today) {
  // 设计中: PO ≤ 今天 且 BOM归档 > 今天
  // 采购中: BOM归档 ≤ 今天 且 齐料 > 今天
  // 机装中: 机装开始 ≤ 今天 且 机装完成 > 今天
  // 机装完成: 机装完成 ≤ 今天 且 电装开始 > 今天
  // 电装中: 电装开始 ≤ 今天 且 电装完成 > 今天
  // 调试中: 调试开始 ≤ 今天 且 调试完成 > 今天
  // ...
}
```

### 负荷计算

```javascript
// 负荷 = 存量 + 完成
stats.machine_load = stats.machine_ongoing + stats.machine_complete;
stats.elec_load = stats.elec_ongoing + stats.elec_complete;
stats.debug_load = stats.debug_ongoing + stats.debug_complete;
```

## 数据结构

### 项目数据

```javascript
{
  id: "uuid",
  contract_no: "DX2409-197",
  customer: "CATL",
  region: "IDN-L1-1",
  process_name: "顶盖焊接机",
  machine_type: "焊接机",
  base: "溧阳",
  po_date: "2024-09-01",
  design_end: "2024-09-15",
  purchase_end: "2024-10-01",
  machine_install_start: "2024-10-05",
  machine_install_end: "2024-10-20",
  elec_install_start: "2024-10-15",
  elec_install_end: "2024-10-25",
  debug_start: "2024-10-20",
  debug_end: "2024-11-05",
  ship_plan_date: "2024-11-10",
  week_number: "2026-W13",
  data_version: 1,
  imported_at: "2026-04-01T10:00:00"
}
```

## 开发规范

1. **路由层**: 负责处理HTTP请求/响应，调用服务层
2. **服务层**: 实现业务逻辑，处理数据计算
3. **数据层**: 负责数据持久化操作
4. **工具类**: 通用功能封装

## 开发文档入口

为了支撑长期迭代，项目已补充一套高颗粒度开发规范，建议优先查阅：

- `docs/dev-specs/README.md`
- `docs/dev-specs/01-architecture.md`
- `docs/dev-specs/02-api-spec.md`
- `docs/dev-specs/03-ui-page-spec.md`
- `docs/dev-specs/04-engineering-workflow.md`
- `docs/dev-specs/05-data-model-spec.md`
- `docs/dev-specs/06-version-management.md`

## 版本历史

- **v2.0.0** (2026-04-01) - 初始版本，完整功能实现
