# 重构前基线文档 — 2026-04-21

> 本文档记录减法重构前的完整功能清单，作为重构后的对照基线。

---

## 前端路由（7个）

| 路由 | 页面组件 | 功能描述 |
|------|----------|----------|
| `/` | `Dashboard.jsx` | 看板首页（含视图系统、图表配置、数据集、联动） |
| `/projects` | `Projects.jsx` | 项目列表管理 |
| `/import` | `Import.jsx` | Excel 数据导入（对内/对外交付计划） |
| `/machine-types` | `MachineTypes.jsx` | 机型配置管理 |
| `/weekly-report` | `WeeklyReport.jsx` | 周报对比 |
| `/delivery-plan` | `DeliveryPlan.jsx` | 交付计划 |
| `/manpower` | `Manpower.jsx` | 人力配置分析 |

## Dashboard 子组件（当前）

### 图表相关
- `ChartRenderer.jsx` — ECharts 渲染器（支持 pie/bar/line）
- `ChartRendererDebug.jsx` — 调试组件
- `ChartCard.jsx` — 图表卡片（含配置/明细/删除按钮）
- `ChartBuilder.jsx` — 图表构建器
- `ChartConfigPanel.jsx` / `ChartConfigPanel/` — 图表配置面板
- `ChartDataDetail.jsx` — 图表数据明细面板

### 数据集相关
- `DatasetConfig.jsx` / `DatasetConfig/` — 数据集配置
- `pages/DatasetManager.jsx` — 数据集管理页面

### 布局相关
- `DashboardGrid.jsx` — react-grid-layout 拖拽布局 + 视图管理器(ViewManager)
- `LayoutToolbar.jsx` — 布局工具栏（保存/重置/添加图表）
- `ViewManager` — 视图切换/新建/删除

### 其他
- `FilterBar.jsx` — 全局筛选栏（base/timeRange/periodType）
- `KPICards.jsx` — KPI 指标卡
- `SpaceAnalysisTables.jsx` — 厂房空间分析表格
- `hooks/useChartLinkage.jsx` — 图表联动系统

## 后端路由模块（17个）

| 模块 | 路径 | 说明 |
|------|------|------|
| upload | `/api/upload` | 标准文件上传 |
| upload-real | `/api/upload-real` | 实际格式导入 |
| import | `/api/import` | 导入管理 |
| stats | `/api/stats` | 统计查询 |
| api-week-import | `/api/week-data` | 周数据 |
| chart | `/api/chart` | 图表配置+数据（重复注册×2） |
| manpower | `/api/manpower` | 人力配置 |
| machineTypes | `/api/machine-types` | 机型管理 |
| export | `/api/export` | 导出 |
| auth | `/api/auth` | 认证 |
| projects | `/api/projects` | 项目数据 |
| dashboard | `/api/dashboard` | 看板数据（延期风险等） |
| datasets | `/api/datasets` | 数据集管理 |
| weeklyReport | `/api/weekly-report` | 周报 |
| views | `/api/views` | 视图配置管理 |
| space | `/api/space` | 厂房空间分析 |

## 数据库集合（JSON）

```
projects(2180) | weeklyVersions | views(0) | users(4)
machineTypes(0) | manpowerConfig | stageConfig | weeklyReports(0)
stageDefinitions | manpowerTypes | stageManpowerMap | coefficients
purchaseCapacityConfig | spaceConfig(4)
```

## 减法后将删除的功能

- ❌ 视图新建/删除
- ❌ 图表添加/删除/配置
- ❌ 布局拖拽调整
- ❌ 数据集管理
- ❌ 图表联动
- ❌ 图表数据明细面板
- ❌ 厂房空间分析表格（改为场地负荷视图中的组合图）

---
*归档日期：2026-04-21*
