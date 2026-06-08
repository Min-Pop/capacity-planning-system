# 数据逻辑说明文档

> 本文档记录产能规划系统的数据导入、存储、清理和查询逻辑。
> 最后更新：2026-04-24

---

## 一、周次管理机制

### 1.1 周次版本记录

每次导入 Excel 文件时，系统会创建一个 `weeklyVersions` 记录：

```json
{
  "id": "uuid",
  "week_number": "2026-W17",
  "project_count": 974,
  "imported_at": "2026-04-24T08:35:05.420Z",
  "file_name": "每周二：更新各项目内（外）交付计划0424.xlsx"
}
```

### 1.2 项目周次标记

每个项目对象都包含以下字段：

| 字段 | 说明 |
|------|------|
| `week_number` | 所属周次，如 `2026-W17` |
| `data_version` | 数据版本号（当前固定为 1）|
| `imported_at` | 导入时间戳 |
| `sheet_source` | 数据来源工作表（对内/对外交付计划）|

### 1.3 周次覆盖策略

同一周次重复导入时，系统会先**删除该周次的全部旧项目**，再写入新数据。这是**整周替换**，不是增量更新。

```
导入流程：
1. 解析 Excel → 2. 文件内去重 → 3. deleteProjectsByWeek(目标周次) → 4. 写入新项目
```

---

## 二、Excel 解析规则

### 2.1 工序名称与机型简称

Excel 的"对内交付计划汇总"中有两列与工序相关：

| 列 | 表头 | 映射字段 | 说明 |
|----|------|----------|------|
| 列 5 | `工序名称` | `process_name` | **原始工序名称**，如 `超声波A`、`转接片B` |
| 列 50 | `机型简称` | `machine_type` | **清洗后的标准机型名**，如 `超声波`、`转接片` |

**注意**：`process_name` 保留原始值（含 A/B/C 等产线后缀），用于去重和明细展示；`machine_type` 用于机型统计和筛选。

### 2.2 合同号过滤

导入时**不过滤**空合同号的项目。所有有效数据行都会进入数据库，包括：
- 合同号含 `DX` 的正式合同项目
- 合同号为 `待下单`、`/` 或空的未下单项目

---

## 三、导入去重策略

### 3.1 文件内去重

同一 Excel 文件内，按以下规则去重：

```javascript
// 有有效合同号（含 DX）
const key = `${customer}|${region}|${process_name}|${batch}|${contract_no}`;

// 无有效合同号（不含 DX）
const key = `${customer}|${region}|${process_name}|${batch}`;
```

### 3.2 合同号有效性判断

- **有效合同号**：`contract_no` 包含 `"DX"` 关键字
- **无效合同号**：`contract_no` 不包含 `"DX"`（如 `待下单`、空值、`/`）

---

## 四、数据清理规则（核心）

### 4.1 清理时机

每次导入完成后，系统自动执行一次全局数据清理 `cleanupProjectHistory()`。

### 4.2 清理逻辑

策略：**最新周次全部保留，历史周次只保留有合同号的**

```
对于每组项目记录（按 customer|region|process_name|batch 分组）：
1. 按 week_number 降序排列（如 2026-W17 > 2026-W13）
2. 如果该组最新记录属于最新周次 → 保留该记录（无论是否有合同号）
3. 如果该组最新记录属于历史周次：
   - 有有效合同号（含 DX）→ 保留该记录
   - 无有效合同号（未下单）→ 删除该记录
```

### 4.3 清理效果

| 场景 | 最新周次 | 历史周次 |
|------|----------|----------|
| 有效合同号（含 DX）| 保留 | 保留最新一条 |
| 无效合同号（未下单）| 保留 | **删除** |

---

## 五、看板数据查询逻辑

### 5.1 默认模式（推荐）

当用户不选择具体周次时，看板使用 **"最新周次（含历史）"** 模式：

```
返回数据集 = A ∪ B

A = 最新周次的全部项目（含未下单）
B = 不在最新周次中、但 contract_no 包含 "DX" 的项目，取每个项目的最新周次记录
      （即：历史上正式立项但已出货/移除的项目）
```

### 5.2 特定周次模式

当用户选择了具体周次（如 `2026-W13`）时，只看该周次的数据：

```
返回数据集 = 该周次的全部项目
```

### 5.3 API 行为

| 请求参数 | 返回数据 |
|----------|----------|
| `GET /api/projects` 或不传 weekNumber | 最新周次 + 已移除有合同号历史记录 |
| `GET /api/projects?weekNumber=latest` | 同上 |
| `GET /api/projects?weekNumber=2026-W13` | 仅 2026-W13 周次的项目 |

---

## 六、阶段统计逻辑

### 6.1 阶段推断（日期驱动）

系统**完全基于日期字段**推断项目当前阶段，不使用 Excel 的 `current_stage` 字段：

```javascript
if (today >= ship_plan_date)      → 'ship'      (出货)
if (today >= debug_end)           → 'ship'
if (today >= debug_start)         → 'debug'     (调试)
if (today >= elec_install_end)    → 'debug'
if (today >= elec_install_start)  → 'elec'      (电装)
if (today >= machine_install_end) → 'elec'
if (today >= machine_install_start)→ 'machine'  (机装)
if (today >= purchase_end)        → 'purchase'  (采购)
if (today >= design_end)          → 'purchase'
else                               → 'design'    (设计)
```

### 6.2 与 Excel 当前阶段的差异

Excel `current_stage` 列的值包括：`设计中`、`采购中`、`装配中`、`调试中`、`待发货`、`已出货` 等。

系统推断结果与 Excel 当前阶段**约有 35% 的项目不一致**，主要原因是：
- Excel 中的阶段可能是人工维护的，更新滞后于实际日期
- 系统没有 `"装配中"` 阶段，而是拆分为 `"机装中"` 和 `"电装中"`

---

## 七、人力负荷分析逻辑

### 7.1 基本单位：人天

人力分析以**人天**为基本单位，不再使用"工时"概念。

- `coefficient`（机型系数）：**人/台/天**，表示每台设备在该阶段每天需要的人力
- `quantity`：项目设备数量（默认 1）
- 某项目在某阶段**每天**的人力需求 = `quantity × coefficient`

### 7.2 按天计算

对目标月份的每一天，遍历所有项目，判断该项目某天是否处于某阶段：

```javascript
// 判断某天是否在阶段日期区间内
function containsDate(start, end, targetDate) {
    return targetDate >= start && targetDate <= end;
}

// 某天的阶段需求 = 所有处于该阶段的项目的人天之和
for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, month - 1, d);
    dailyDemand.design = projects
        .filter(p => containsDate(p.design_start, p.design_end, date))
        .reduce((sum, p) => sum + (p.quantity || 1) * coefficient.design, 0);
    // 同理计算 purchase, machine, elec, debug
}
```

### 7.3 采购阶段特殊处理

采购阶段没有独立的 `purchase_start` 字段，其时间区间为：
- **开始**：`design_end`
- **结束**：`purchase_end`

如果 `design_end` 为空，则不计算该项目的采购阶段需求。

### 7.4 统计维度

支持三种统计粒度：

| 粒度 | 说明 | 计算方式 |
|------|------|----------|
| `day` | 按天 | 每日各阶段需求直接展示 |
| `week` | 按周 | 每周内每日需求的平均值 |
| `month` | 按月 | 月内每日需求的平均值 |

### 7.5 供给与缺口

| 字段 | 来源 |
|------|------|
| `设计工程师` | `manpowerConfig.personnel.design_engineer` |
| `采购工程师` | `manpowerConfig.personnel.purchase_engineer` |
| `机装工` | `manpowerConfig.personnel.machine_installer` |
| `电装工` | `manpowerConfig.personnel.elec_installer` |
| `调试工` | `manpowerConfig.personnel.debugger` |

```javascript
缺口 = 峰值需求 - 配置人数
负荷率 = (峰值需求 / 配置人数) × 100%
状态 = 任一阶段负荷率 > 100% ? 'overload' : 'normal'
```

### 7.6 机型系数

`coefficient` 来自**机型配置**（`machineTypes` 表）。若机型表为空或匹配不到，使用默认值：

| 阶段 | 默认系数（人/台/天）|
|------|---------------------|
| design | 1.0 |
| purchase | 0.5 |
| machine_install | 1.0 |
| elec_install | 1.0 |
| debug | 1.0 |

---

## 八、机型定义

### 8.1 机型简称

机型配置表（`machineTypes`）新增字段 `short_name`（机型简称），用于对应 Excel 列 50 的"机型简称"。

| 字段 | 说明 |
|------|------|
| `name` | 机型全称（如：超声波焊接机）|
| `short_name` | 机型简称（如：超声波）|
| `keywords` | 匹配关键字数组，用于自动识别工序名称 |

---

## 九、导入历史

### 9.1 数据结构

```json
{
  "weekNumber": "2026-W17",
  "count": 974,
  "huizhou": 712,
  "liyang": 262,
  "importedAt": "2026-04-24T08:35:05.420Z",
  "fileName": "每周二：更新各项目内（外）交付计划0424.xlsx"
}
```

### 9.2 操作

- **查看**：点击"查看"按钮，跳转至该周次的项目列表
- **删除**：点击"删除"按钮，调用 `POST /api/upload-real/clear-by-week`，删除该周次全部项目数据
- **清空所有**：点击"清空所有"按钮，删除所有周次的全部项目数据

---

## 十、图表时间轴

### 10.1 标签格式

| 间隔类型 | 标签示例 | 说明 |
|----------|----------|------|
| 按天 | `4/24`、`4/26` | 月/日 |
| 按周 | `4/24`、`5/1` | 每周起始日 |
| 按半月 | `4/1`、`4/15` | 每月 1 日和 15 日 |
| 按月 | `1月`、`2027年1月` | 当年只显示月份，跨年显示年份 |

### 10.2 柱形图数值标签

柱形图（场地需求/人力需求）顶部显示数值：
- 小于 10000：显示原始数字
- 大于等于 10000：显示 `x.x万`（如 `8.2万`）
