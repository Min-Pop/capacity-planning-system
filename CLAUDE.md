# CLAUDE.md - 产能规划系统 AI 助手配置

> 本项目已整合 Everything Claude Code (ECC) 最佳实践

## 🎯 快速命令

使用以下命令加速开发：

| 命令 | 用途 |
|------|------|
| `/code-review` | 代码审查 |
| `/e2e` | 运行 E2E 测试 |
| `/tdd` | TDD 开发流程 |
| `/verify` | 验证代码质量 |
| `/test-coverage` | 检查测试覆盖率 |
| `/quality-gate` | 质量门禁检查 |

## 📚 可用技能

### 核心技能

- **frontend-patterns** - React/前端开发模式
- **backend-patterns** - Node.js/后端开发模式
- **design-system** - 设计系统规范
- **api-design** - API 设计规范

### 质量保障

- **tdd-workflow** - 测试驱动开发
- **e2e-testing** - E2E 测试 (Playwright)
- **verification-loop** - 验证循环
- **security-review** - 安全审查

## 📋 编码规范

### 前端 (React + Tailwind)

```jsx
// ✅ 推荐的组件结构
function DashboardCard({ title, children, variant = 'default' }) {
  return (
    <div className={`card card-${variant}`}>
      <h3>{title}</h3>
      {children}
    </div>
  );
}

// ✅ 使用自定义 Hooks
function useStats(weekNumber) {
  const [stats, setStats] = useState(null);
  
  useEffect(() => {
    fetch(`/api/stats/phase?week=${weekNumber}`)
      .then(r => r.json())
      .then(setStats);
  }, [weekNumber]);
  
  return stats;
}
```

### 后端 (Node.js + Express)

```javascript
// ✅ Repository 模式
class ProjectRepository {
  async findAll(filters) {
    let query = db('projects').select('*');
    if (filters?.week) {
      query = query.where('week_number', filters.week);
    }
    return await query;
  }
}

// ✅ Service 层
class ProjectService {
  constructor(repo) {
    this.repo = repo;
  }
  
  async getWeeklyProjects(weekNumber) {
    return await this.repo.findAll({ week: weekNumber });
  }
}
```

## 🔧 项目结构

```
WPS-Project/
├── .claude/
│   ├── commands/     # AI 命令
│   ├── rules/        # 编码规则
│   └── skills/       # 技能库
├── client/           # React 前端
├── src/              # Node.js 后端
├── tests/            # 测试
└── CLAUDE.md         # 本文件
```

## 🧪 测试要求

- **单元测试**: Jest，覆盖率 > 80%
- **集成测试**: Supertest + Jest
- **E2E 测试**: Playwright，覆盖核心流程

## 🔒 安全规范

- 所有 API 端点验证输入
- 使用参数化查询防 SQL 注入
- 敏感配置使用环境变量

## 🚀 开发流程

1. **任务开始**: 阅读相关技能文件
2. **编码**: 遵循 TDD，先写测试
3. **审查**: 使用 `/code-review`
4. **验证**: 使用 `/verify`
5. **完成**: 确保测试通过

---

*Powered by Everything Claude Code (ECC) v1.10.0*
