# Issue #8 / #13 代码审核报告

审核日期：2026-06-10  
范围：仅源码审查，未修改业务源码。

## 审核结论

- Issue #8：确认存在。前端共有 15 个源码文件自行定义 API 地址，其中 14 个使用错误的 `localhost:3004` fallback，`useSpaceAnalysis.js` 完全硬编码。生产环境未设置 `VITE_API_URL` 时，浏览器会请求访问者本机，功能必然失败。
- Issue #13：确认存在两个独立问题。
  1. `isFormalContractNo()` 把“包含 DX”错误地等同于“正式合同”，历史正式合同若不含 DX，会被排除在已出货推导之外。
  2. `/api/projects?weekNumber=<具体周次>` 返回纯周快照，并统一标记为 `active`，确实绕过“历史缺失合同合并为已出货”的逻辑。但这更像接口语义未明确，不能直接把所有具体周次查询改成累计视图，否则会破坏历史快照和周报语义。

## Issue #8：API 地址硬编码

### [高] 生产部署会请求客户端 localhost

**位置**

- `client/src/stores/auth.js:6`
- `client/src/stores/dashboard.js`
- `client/src/pages/*.jsx`
- `client/src/pages/Dashboard/components/FilterBar.jsx`
- `client/src/pages/Dashboard/views/*.jsx`
- `client/src/pages/Dashboard/hooks/useSpaceAnalysis.js:8`

**根因**

各模块直接拼接完整 URL：

```javascript
const API_BASE_URL =
    import.meta.env.VITE_API_URL || 'http://localhost:3004/api';
```

Vite 开发服务器已经代理 `/api` 到 `localhost:3004`，生产环境也由 Express 同源提供 `public/dist`，因此默认值应为同源 `/api`。`useSpaceAnalysis.js` 甚至不读取环境变量，任何非本机部署都会失败。

### 建议修复

新增统一模块 `client/src/config/api.js`：

```javascript
import axios from 'axios';

export const API_BASE_URL = (
    import.meta.env.VITE_API_URL || '/api'
).replace(/\/+$/, '');

export const apiClient = axios.create({
    baseURL: API_BASE_URL
});
```

调用方统一改为相对 API 路径：

```javascript
import { apiClient } from '../config/api';

const response = await apiClient.get('/projects', { params });
```

`useSpaceAnalysis.js` 应改为：

```javascript
import { apiClient } from '../../../config/api';

const [analysisRes, configRes] = await Promise.all([
    apiClient.get('/space/analysis', { params: { year, base } }),
    apiClient.get('/space/config', { params: { year } })
]);
```

认证逻辑也应操作同一个实例，不能继续只修改全局 `axios.defaults`：

```javascript
apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
delete apiClient.defaults.headers.common.Authorization;
```

更稳妥的后续方案是请求拦截器从认证存储读取 token，但本次修复使用现有 hydration 逻辑迁移到 `apiClient`，改动更小。

### 范围说明

`client/vite.config.js:26` 的代理目标是开发服务器配置，不会进入浏览器产物，可以保留；如需可配置本地后端端口，可单独使用 Node 侧环境变量。`tests/e2e`、Swagger server URL 和后端常量不属于本 Issue 的前端运行时硬编码范围。

### 测试建议

1. 新增配置单元测试：未设置 `VITE_API_URL` 时 base URL 为 `/api`。
2. 设置 `VITE_API_URL=https://example.test/custom-api/` 时应去除尾部 `/`。
3. 构建后检索 `public/dist`，不得出现 `http://localhost:3004/api`。
4. 使用非 localhost 主机打开生产构建，验证登录、项目、看板和空间分析请求均为同源 `/api/*`。

## Issue #13：历史正式合同未计入已出货

### [高] 正式合同识别规则错误收窄为 DX 合同

**位置**

- `src/utils/projectIdentity.js:9-12`
- `src/utils/projectIdentity.js:35-50`
- `tests/unit/project-identity.test.js:9-22`

**根因**

当前正则：

```javascript
/^[A-Z0-9]*DX[A-Z0-9][A-Z0-9-]*$/
```

要求合同号必须含 `DX`。`buildCurrentProjectSet()` 又只将 `isFormalContractNo()` 为真的历史记录加入 `shippedByContract`。因此任何不含 DX 的历史正式合同即使从最新周消失，也会在 `projectIdentity.js:43` 被直接跳过。

现有测试只覆盖 DX 形式，无法保护历史合同格式。仓库当前不含 `data/db.json`，无法从实际数据确认全部历史前缀，最终规则应以真实历史样本和导入规范为依据。

### 建议修复

不要继续用“包含 DX”判断正式合同。应先显式排除业务占位值，再验证合同号具有稳定编号特征：

```javascript
const NON_CONTRACT_VALUES = new Set([
    '',
    '/',
    '待下单',
    '未评审',
    '申请中',
    '未下单',
    '暂无'
]);

function isFormalContractNo(value) {
    const contractNo = normalizeContractNo(value);

    if (NON_CONTRACT_VALUES.has(contractNo)) {
        return false;
    }

    // 至少包含一个字母和一个数字，仅允许常见合同号字符。
    return /[A-Z]/.test(contractNo)
        && /\d/.test(contractNo)
        && /^[A-Z0-9][A-Z0-9._/-]*$/.test(contractNo);
}
```

如业务能提供确定前缀，优先采用配置化白名单，例如 `DX|JSDX|HT|...`，比宽泛格式校验更可靠。无论采用哪种规则，都必须加入真实历史合同样本，避免把客户备注误判为合同号。

### [中] 具体周次查询绕过已出货合并

**位置**

- `src/models/database.js:402-405`
- `src/models/database.js:426-441`
- `src/routes/projects.js:19-23`

**现状**

`latest` 会调用 `buildCurrentProjectSet()`，并把历史缺失合同标记为：

```javascript
lifecycle_status: 'shipped'
current_stage: 'done'
```

具体周次则调用 `getProjectsByWeek()`，所有记录均标记为 `active`。因此前端选择具体周次后，“已出货”统计会消失。

### 推荐接口语义

保留两种明确模式：

- `snapshot`：仅返回指定周原始快照，用于周报和历史回放。
- `planning`：以指定周为基准，合并此前出现、但该周缺失的正式合同并标记为已出货，用于 Dashboard/交付计划。

建议将集合构造器参数从 `latestWeek` 改为 `targetWeek`，且只读取不晚于目标周的数据：

```javascript
function buildProjectSetAtWeek(projects, targetWeek) {
    const scopedProjects = projects.filter(project =>
        (project.week_number || '').localeCompare(targetWeek) <= 0
    );
    // 后续 active/shipped 推导复用现有逻辑，基准周改为 targetWeek。
}
```

模型层提供清晰方法：

```javascript
function getProjectsForPlanning(targetWeekNumber = 'latest') {
    const targetWeek = !targetWeekNumber || targetWeekNumber === 'latest'
        ? getLatestWeekNumber()
        : targetWeekNumber;

    return enrichProjectSet(
        buildProjectSetAtWeek(getAllProjects(), targetWeek),
        targetWeek
    );
}

function getProjectsSnapshot(weekNumber) {
    return getProjectsByWeek(weekNumber);
}
```

路由建议显式接受模式：

```javascript
const { base, weekNumber = 'latest', mode = 'planning' } = req.query;

const projects = mode === 'snapshot'
    ? db.getProjectsSnapshot(weekNumber)
    : db.getProjectsForPlanning(weekNumber);
```

如果不能变更 API 契约，至少应让 Dashboard 固定请求 `weekNumber=latest`；但这只能规避前端触发路径，不能修复具体周次的规划视图。

### 额外一致性问题

`src/routes/projects.js:72` 的历史查询使用原始字符串严格相等：

```javascript
p.contract_no === project.contract_no
```

大小写、空格或分隔符格式变化会切断同一合同历史。建议正式合同使用 `normalizeContractNo()` 比较；非正式项目使用 `getProjectIdentity()` 比较。

### 必需测试

1. `isFormalContractNo()` 接受真实历史非 DX 合同，例如 `HT2024-001`。
2. 占位值、纯文本、纯数字和 `/` 不得被识别为正式合同。
3. 非 DX 正式合同从目标周消失时进入 `shipped`。
4. 同一合同大小写和空格不同仍视为同一身份。
5. `planning` 模式在具体周次合并此前已出货项目。
6. `snapshot` 模式只返回目标周原始记录。
7. 构造历史周视图时不得读取目标周之后的数据，防止“未来数据穿越”。
8. `/api/projects` 集成测试必须断言项目内容和 `lifecycle_status`，不能只断言返回数组。

## 修复顺序

1. 先补充 Issue #13 的真实合同样本和单元测试，确定正式合同规则。
2. 重构按目标周构造项目集合，明确 `planning`/`snapshot` 语义。
3. 补齐 `/api/projects` 集成测试。
4. 新增前端统一 API 模块并批量迁移 15 个调用文件。
5. 执行 Jest、前端构建，并检查构建产物不含前端运行时 localhost API 地址。

## 合并判定

当前两个 Issue 均应在发布前修复。Issue #8 会直接导致非本机部署不可用；Issue #13 会造成已出货数量和阶段统计错误。Issue #13 在没有真实历史合同样本、规划/快照语义未明确前，不建议仅通过放宽正则或删除具体周次分支快速合并。
