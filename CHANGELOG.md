# 变更记录

本文件用于记录项目版本演进，作为当前工作区的版本历史主入口。

---

## [未合并] fix/delivery-plan-table-alignment - 2026-06-08

### 问题描述

交付计划看板（DeliveryPlan）表格表头与数据行未对齐：
- 竖排表头（序号/客户/区域/拉线/基地/合同号/机型）与数据行存在视觉偏移
- 原因为 `table-layout: auto` 下浏览器独立计算 thead/tbody 列宽，竖排文字与横排文字的 intrinsic size 不同导致边界漂移

### 修改内容

**文件 1: `client/src/index.css`**
- `.delivery-plan-table` 新增 `table-layout: fixed;`，强制固定列宽布局

**文件 2: `client/src/pages/DeliveryPlan.jsx`**
- `<table>` 元素新增内联 `style={{ tableLayout: 'fixed' }}`，确保样式最高优先级生效
- 表头后 6 列：`min-w-[90px]` / `min-w-[80px]` → 改为明确的 `w-[90px]` / `w-[80px]`，适配 fixed 布局
- 数据行全部 13 个 `<td>`：补上与表头 `<th>` 完全对应的宽度类（`w-12` / `w-14` / `w-10` / `w-20` / `w-16` / `w-28` / `w-24` / `w-[90px]` / `w-[80px]`）
- 数据行前 7 个 `<td>`：补充 `text-center`，与竖排表头的居中视觉效果保持一致

### 验证方式

- 开发环境：`http://localhost:5173`
- 生产构建：`cd client && npm run build` 后通过 `http://localhost:3004` 访问

---

## v2.0.0 - 2026-04-14

### 基线说明

- 建立项目级开发规范文档体系
- 明确架构、接口、页面、数据模型、工程流程、版本管理规范
- 建立 KIMI + GitHub Copilot 协作开发流程
- 建立官方 Kimi Code 接入与 VS Code 可视化终端执行方式

### 当前状态

- 当前系统处于 v2.0 阶段
- 适合继续按功能点进行增量迭代
- 后续新增小功能或修复问题时，建议从 v2.0.1 开始继续记录

---

## 版本记录查看方式

可通过以下位置查看版本记录：

1. 项目当前版本号：package.json 中的 version 字段
2. 项目变更历史：本文件 CHANGELOG.md
3. 项目开发规范：docs/dev-specs/06-version-management.md

如果后续补齐 Git 仓库管理，还可通过 Git tag 和提交历史查看完整版本轨迹。
