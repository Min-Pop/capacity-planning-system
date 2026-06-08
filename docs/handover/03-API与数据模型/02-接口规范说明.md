# 接口规范说明

## 1. 总则

本文件约束项目所有 HTTP API 的设计方式、路径命名、认证规则、返回结构与错误处理。

目标：

- 让前后端联调成本最低
- 让新增接口具备统一风格
- 让测试与文档可以直接复用接口定义

---

## 2. 基础规则

### 2.1 Base Path

统一前缀：

- `/api`

常见完整示例：

- `/api/auth/login`
- `/api/projects`
- `/api/upload-real/analyze-real`

### 2.2 返回结构规范

推荐统一使用以下格式：

```json
{
  "success": true,
  "data": {},
  "message": "操作成功"
}
```

失败时：

```json
{
  "success": false,
  "error": "错误说明",
  "details": []
}
```

### 2.3 状态码规范

| 状态码 | 用途 |
|--------|------|
| 200 | 查询成功 |
| 201 | 创建成功 |
| 400 | 参数错误/业务校验失败 |
| 401 | 未登录或 token 无效 |
| 403 | 无权限 |
| 404 | 资源不存在 |
| 409 | 数据冲突 |
| 500 | 服务内部异常 |

---

## 3. 认证与权限

### 3.1 认证方式

- 使用 Bearer Token
- 登录成功后由前端持久化到 Zustand + localStorage
- 受保护接口必须经过 `authMiddleware`

### 3.2 权限分层

| 角色/中间件 | 作用 |
|-------------|------|
| `authMiddleware` | 已登录可访问 |
| `managerMiddleware` | 经理/管理角色可操作 |
| `adminMiddleware` | 管理员级操作 |
| `optionalAuth` | 可带认证，也可匿名 |

---

## 4. 接口模块分组

| 模块 | 路径前缀 | 主要职责 |
|------|----------|----------|
| 系统 | `/api/health` | 健康检查、运行状态 |
| 认证 | `/api/auth` | 登录、用户信息、密码修改、角色管理 |
| 项目 | `/api/projects` | 项目查询、详情、历史 |
| 导入 | `/api/upload` | 通用导入、配置模板 |
| 实际导入 | `/api/upload-real` | 周次 Excel 实际业务导入 |
| 周次数据 | `/api/week-data` | 周数据列表、周对比 |
| 统计 | `/api/stats` | 阶段统计、负载、基地信息 |
| 看板 | `/api/dashboard` | 看板数据与布局 |
| 图表 | `/api/chart` | 图表聚合与配置 |
| 数据集 | `/api/datasets` | 动态数据集、字段查询 |
| 机型 | `/api/machine-types` | 机型 CRUD 与系数配置 |
| 人力 | `/api/manpower` | 人力基础配置与分析 |
| 周报 | `/api/weekly-report` | 周报生成、变更查询、导出 |
| 导出 | `/api/export` | Excel/PPT 导出 |

---

## 5. 关键接口明细

## 5.1 认证模块

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| POST | `/api/auth/login` | 用户登录 | 公开 |
| GET | `/api/auth/profile` | 获取当前用户信息 | 已登录 |
| PUT | `/api/auth/password` | 修改密码 | 已登录 |
| GET | `/api/auth/users/list` | 用户列表 | 已登录 |
| PUT | `/api/auth/users/:id/role` | 修改角色 | 管理员 |
| PUT | `/api/auth/users/:id/status` | 修改用户状态 | 管理员 |
| POST | `/api/auth/users/:id/reset-password` | 重置密码 | 管理员 |

**登录请求体建议**：

```json
{
  "username": "admin",
  "password": "123456"
}
```

---

## 5.2 导入模块

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/upload/analyze` | 通用 Excel 分析 |
| POST | `/api/upload/confirm` | 确认导入 |
| POST | `/api/upload/cancel` | 取消导入 |
| GET | `/api/upload/export-config-template` | 导出配置模板 |
| POST | `/api/upload/import-config` | 导入配置模板 |
| POST | `/api/upload/reset-config` | 重置配置 |

### 实际业务导入接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/upload-real/analyze-real` | 按业务模板分析实际交付计划文件 |
| POST | `/api/upload-real/confirm-real` | 按周次正式导入 |
| GET | `/api/upload-real/template` | 下载导入模板 |
| GET | `/api/upload-real/history` | 查看导入历史 |
| GET | `/api/upload-real/history/:weekNumber` | 查询某周历史 |
| POST | `/api/upload-real/clear-by-week` | 清空指定周次 |
| POST | `/api/upload-real/clear-all` | 清空全部历史 |

**导入接口约束**：

- 必须校验文件类型与大小
- 必须支持超时提示与失败日志返回
- 同一周次导入应先清旧数据再写新数据
- 应返回项目数、工作表选择结果、日志摘要

---

## 5.3 项目与交付模块

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/projects` | 项目列表，支持周次/基地过滤 |
| GET | `/api/projects/:id` | 项目详情 |
| GET | `/api/projects/:id/history` | 项目历史基线 |

**推荐查询参数**：

| 参数 | 说明 |
|------|------|
| `weekNumber` | 指定周次 |
| `base` | 基地过滤 |
| `search` | 合同号/客户/机型关键字 |

---

## 5.4 周次与周报模块

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/week-data/list` | 获取周次列表 |
| GET | `/api/week-data/:week_number/version` | 获取周版本 |
| POST | `/api/week-data/compare` | 对比两周数据 |
| POST | `/api/weekly-report/generate` | 生成周报 |
| GET | `/api/weekly-report` | 查询周报列表 |
| GET | `/api/weekly-report/by-week/:weekNumber` | 查询某周周报 |
| GET | `/api/weekly-report/changes` | 查询变化项 |
| GET | `/api/weekly-report/new-projects` | 查询新增项目 |
| GET | `/api/weekly-report/shipments` | 查询发货数据 |
| GET | `/api/weekly-report/export` | 导出周报 |

**周对比请求体建议**：

```json
{
  "base_week": "2026-W13",
  "compare_week": "2026-W14"
}
```

返回至少应包含：

- `added`
- `removed`
- `delayed`
- `advanced`

---

## 5.5 看板与图表模块

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/dashboard/data` | 获取看板总览数据 |
| GET | `/api/dashboard/stage/:base/:stage` | 获取指定基地指定阶段数据 |
| GET | `/api/dashboard/overview/:type` | 获取总览卡片数据 |
| GET | `/api/dashboard/layout` | 获取布局 |
| POST | `/api/dashboard/layout` | 保存布局 |
| GET | `/api/chart/data` | 动态图表聚合数据 |
| POST | `/api/chart/config` | 保存图表配置 |
| GET | `/api/chart/configs` | 获取图表配置列表 |
| GET | `/api/datasets` | 获取数据集列表 |
| GET | `/api/datasets/:id/fields` | 获取字段列表 |
| POST | `/api/datasets/:id/query` | 执行数据查询 |

---

## 5.6 机型与人力模块

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/machine-types` | 获取机型列表 |
| GET | `/api/machine-types/stats/overview` | 获取机型统计 |
| POST | `/api/machine-types` | 新增机型 |
| PUT | `/api/machine-types/:id` | 更新机型 |
| PUT | `/api/machine-types/:id/coefficients` | 更新阶段系数 |
| DELETE | `/api/machine-types/:id` | 删除机型 |
| GET | `/api/manpower` | 获取人力配置 |
| PUT | `/api/manpower` | 更新人力配置 |
| POST | `/api/manpower/batch` | 批量更新 |
| GET | `/api/manpower/summary/overview` | 人力汇总 |
| GET | `/api/manpower/analysis/load` | 负载分析 |

---

## 6. 命名规范

### 6.1 路径命名

- 使用小写短横线风格，如 `machine-types`
- 资源集合使用复数名词，如 `projects`
- 操作型子路径使用动词短语，如 `clear-by-week`
- 不允许在路径中掺杂页面语义或中文名称

### 6.2 参数命名

- 查询参数使用 `camelCase`
- 路径参数使用具有业务含义的字段名，如 `:id`、`:weekNumber`
- 请求体字段与数据库字段尽量保持一致，减少映射成本

---

## 7. 错误处理规范

所有接口至少应覆盖以下错误场景：

1. 参数缺失
2. 文件上传失败
3. 数据解析失败
4. 权限不足
5. 目标记录不存在
6. 数据冲突或重复导入
7. 服务器内部异常

错误响应建议包含：

- 错误摘要
- 可读提示
- 必要时附带字段级错误详情

---

## 8. 新增接口实施清单

新增接口前，必须确认：

- [ ] 路径是否符合模块分组
- [ ] 是否已有可复用接口
- [ ] 请求参数是否可被前端直接消费
- [ ] 返回结构是否统一
- [ ] 是否配置了权限中间件
- [ ] 是否补充接口文档
- [ ] 是否有对应测试或最小验证脚本

---

## 9. 接口验收标准

以下条件同时满足，接口设计才算合格：

- 前缀统一，命名清晰
- 权限边界明确
- 参数与响应结构稳定
- 错误信息可读
- 可直接支撑页面渲染和测试回归
