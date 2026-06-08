# 变更日志 - 2026-04-29

## 一、基地层级逻辑重构

### 问题
惠州/溧阳基地逻辑承接不完整。选择\"惠州\"时，未汇总惠州8仓/11仓/12仓的子仓库数据。

### 修改文件
- src/utils/baseUtils.js: 新增 BASE_HIERARCHY、BASE_PARENT_MAP、getBaseSubBases()、getBaseParent()
- src/services/manpower/config.js: getManpowerConfig() 支持子基地继承父基地配置；新增 getManpowerConfigAggregate() 汇总子基地配置
- src/services/manpower/analysis.js: 全局总览和父基地选择时自动汇总子基地配置
- client/src/pages/Manpower.jsx: BASE_OPTIONS 添加惠州8仓/11仓/12仓；全局总览卡片显示父基地汇总
- client/src/pages/Projects.jsx: 基地筛选添加子仓库和外包选项

### 效果
- huizhou -> 自动汇总 huizhou + huizhou8 + huizhou11 + huizhou12
- huizhou8 -> 无单独配置时自动继承 huizhou 配置
- all -> 汇总所有基地及子仓库配置

---

## 二、机型系数批量配置

### 问题
35种机型配置为空，用户需要在\"机型管理\"页面逐个配置，操作繁琐。

### 修改文件
- scripts/batch-create-machine-types.js: 批量导入35种机型（新增）
- src/routes/machineTypes.js: 新增 PUT /api/machine-types/batch-coefficients 批量更新API
- client/src/pages/ManpowerCoefficientTable.jsx: 可编辑机型系数表格（新增）
- client/src/pages/Manpower.jsx: 集成机型系数表格组件

### 功能
- 表格展示全部35种机型，5个阶段系数直接编辑
- Tab/Shift+Tab 左右移动，Enter 下一行
- 支持 Excel 复制粘贴批量填充
- 修改后单元格橙色高亮，一键保存

---

## 三、项目阶段趋势图修复

### 问题1: 所有月份数据一样
**原因**: StageView.jsx 中 inferStage(p) 未传入时间参数，默认使用当前日期。
**修复**: 改为 inferStage(p, point.date)，按对应月份计算项目阶段。

### 问题2: 月份排序错乱（10月、11月、12月在1月前面）
**原因**: ChartRenderer.jsx 中 categories.sort() 按字符串排序。
**修复**:
- 所有 View 的 generateTimeLabels -> generateTimePoints，为每个时间点生成 _sortKey（如 202601、202610）
- ChartRenderer.jsx 所有图表类型（stackBar/bar/line/combo）均按 _sortKey 数字排序

### 问题3: 阶段筛选不生效（取消\"出货\"后仍显示出货数据）
**原因**: 统计时只过滤了当前阶段，未对历史时间点应用阶段筛选。
**修复**: StageView.jsx 统计逻辑增加判断：不在选择范围内的阶段不计入。

### 问题4: inferStage 逻辑错误导致大量项目被误判为出货
**原因**: 使用 ship_plan_date 直接判断出货，导致设计阶段项目在未来时间点被误判。
**修复**: inferStage 改为正序判断阶段，出货条件增加约束（必须有 machine_install_start 且 ship_ready_date 已过）。

### 修改文件
- client/src/pages/Dashboard/views/StageView.jsx
- client/src/pages/Dashboard/views/SpaceView.jsx
- client/src/pages/Dashboard/views/ManpowerView.jsx
- client/src/pages/Dashboard/components/ChartRenderer.jsx

---

## 四、场地负荷图修复

### 问题
场地负荷图表完全为空（所有月份 demand=0）。

### 原因
SpaceView.jsx 中解析月份标签时，label.split('/').map(Number) 对 \"1月\" 返回 [NaN]，导致 labelDate = Invalid Date。

### 修复
改用 parseInt(label.match(/\d+/)?.[0]) 提取月份数字，并设置日期为当月15日。

### 修改文件
- client/src/pages/Dashboard/views/SpaceView.jsx

---

## 五、周次筛选改为下拉选项

### 问题
周次筛选为平铺按钮组，选项多时占用空间且不易选择。

### 修复
FilterBar.jsx 中周次改为 <select> 下拉选择框。

### 修改文件
- client/src/pages/Dashboard/components/FilterBar.jsx
