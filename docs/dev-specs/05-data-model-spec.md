# 数据模型与字段字典

## 1. 目标

本文件用于统一项目中的核心实体、字段命名、业务口径和数据校验规则，避免出现：

- 前后端字段不一致
- 页面展示名称和数据库字段脱节
- 周报、看板、导入模块对同一字段理解不同

---

## 2. 核心实体清单

| 实体 | 作用 | 主要使用模块 |
|------|------|--------------|
| `projects` | 项目交付计划主表 | 导入、项目列表、交付计划、看板、周报 |
| `users` | 用户与权限信息 | 登录、权限控制 |
| `machine_types` | 机型定义与匹配规则 | 机型配置、人力系数 |
| `manpower_config` | 阶段人力参数 | 人力分析、看板 |
| `views` | 看板布局与图表视图配置 | Dashboard |
| `weekly_versions` | 周次版本记录 | 周次管理、导入历史 |
| `weekly_reports` | 周报生成结果 | 周报系统、导出 |

---

## 3. 项目主表字段字典

### 3.1 标识字段

| 字段 | 类型建议 | 含义 | 是否核心 |
|------|----------|------|----------|
| `id` / `project_id` | string | 项目主键 | 是 |
| `contract_no` | string | 合同号/项目唯一业务标识 | 是 |
| `week_number` | string | 周次版本，如 2026-W14 | 是 |
| `data_version` | number | 数据版本号 | 否 |

### 3.2 基础业务字段

| 字段 | 含义 |
|------|------|
| `customer` | 客户名称 |
| `project_name` | 项目名称 |
| `process_name` | 工序/设备名称 |
| `short_name` | 简称 |
| `region` | 区域 |
| `line` | 拉线 |
| `base` | 装配基地/仓位 |
| `batch` | 批次 |
| `quantity` | 数量 |
| `pmo` | 项目负责人 |
| `salesperson` | 销售负责人 |

### 3.3 阶段时间字段

| 字段 | 说明 |
|------|------|
| `design_start` | 设计开始 |
| `design_end` | 设计完成 / BOM 清单 |
| `purchase_end` | 采购完成 / 齐料 |
| `material_issue_start` | 发料开始 |
| `material_issue_end` | 发料完成 |
| `machine_install_start` | 机装开始 |
| `machine_install_end` | 机装完成 |
| `elec_install_start` | 电装开始 |
| `elec_install_end` | 电装完成 |
| `assembly_end` | 装配完成 |
| `debug_start` | 调试开始 |
| `debug_end` | 调试完成 |
| `fat_start` | FAT 开始 |
| `fat_end` | FAT 完成 |
| `pack_end` | 打包完成 |
| `ship_ready_date` | 发货就绪 |
| `ship_plan_date` | 计划发货 |
| `customer_required_date` | 客户要求交期 |

### 3.4 状态字段

| 字段 | 说明 |
|------|------|
| `current_stage` | 当前阶段 |
| `status` | 当前业务状态 |
| `imported_at` | 导入时间 |
| `created_at` | 创建时间 |
| `updated_at` | 更新时间 |

---

## 4. 页面显示字段与数据库字段映射

| 页面显示名 | 字段名 | 用途页面 |
|------------|--------|----------|
| 合同号 | `contract_no` | 项目列表、周报、交付计划 |
| 客户 | `customer` | 交付计划、周报 |
| 工序名称 | `process_name` | 项目列表、交付计划、看板 |
| 区域 | `region` | 项目列表、看板、周报 |
| 拉线 | `line` | 交付计划、周报 |
| 基地 | `base` | 项目列表、看板 |
| 当前阶段 | `current_stage` | 项目列表、看板 |
| 调试完成 | `debug_end` | 项目列表、交付计划 |
| 计划发货 | `ship_plan_date` | 项目列表、交付计划、周报 |

---

## 5. Excel 导入字段映射建议

| Excel 列名 | 系统字段 |
|------------|----------|
| 合同名称 / 合同号 | `contract_no` |
| 工序名称 | `process_name` |
| 区域/拉线 | `region` / `line` |
| 装配基地 | `base` |
| 机装开始时间 | `machine_install_start` |
| 机装完成时间 | `machine_install_end` |
| 电装开始时间 | `elec_install_start` |
| 电装完成时间 | `elec_install_end` |
| 调试完成时间 | `debug_end` |
| 计划发货时间 | `ship_plan_date` |

如表头包含换行符，导入层应负责兼容转换，不应把异常格式传播到业务层。

---

## 6. 阶段口径统一

建议统一使用以下阶段代码：

| 阶段代码 | 中文名 |
|----------|--------|
| `design` | 设计 |
| `purchase` | 采购 |
| `material` | 发料 |
| `machine` | 机装 |
| `elec` | 电装 |
| `debug` | 调试 |
| `ship` | 发货 |

注意：

- 页面可显示中文名
- 数据层与接口层建议使用英文代码
- 前端阶段标签应通过映射表统一转换，不允许散落硬编码

---

## 7. 数据质量规则

### 必填字段

以下字段导入时应尽量保证完整：

- `contract_no`
- `process_name`
- `region`
- `week_number`

### 唯一性建议

业务去重键建议优先采用：

- `contract_no + process_name + region + week_number`

### 日期规则

- 日期统一使用可解析格式
- 无效日期不得直接写入分析逻辑
- 展示层负责格式化，存储层保持标准值

---

## 8. 数据一致性要求

1. 周报对比使用的字段键必须稳定。
2. 页面字段名称必须与接口字段保持一致。
3. 新增业务字段时，必须同时更新：
   - 导入映射
   - 接口文档
   - 页面文档
   - 测试数据

---

## 9. 验收标准

数据模型规范生效的标志是：

- 前后端对同一字段无歧义
- 周次、合同号、阶段口径一致
- 导入、看板、周报三条链路字段含义一致
- 新人可根据本文件快速理解主要业务字段
