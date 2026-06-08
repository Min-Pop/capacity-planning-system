# 产能规划系统 - 快速启动指南

## 🚀 启动项目

### 方式 1：直接启动
```bash
npm start
```
访问：http://localhost:3004

### 方式 2：开发模式（自动重启）
```bash
npm install -g nodemon
nodemon src/app.js
```

## 📊 系统状态

### 默认账号
| 用户名 | 密码 | 角色 |
|--------|------|------|
| admin-001 | 123456 | 管理员 |
| admin | 123456 | 管理员 |
| manager | 123456 | 部门经理 |

### 示例数据
已预置 3 个示例项目：
- 顶盖焊接机（惠州）
- 密封钉焊接机（溧阳）
- CTP焊接机（惠州）

## 🔧 主要功能

### 1. 数据导入
- 访问：`/views/import.html`
- 支持 Excel 文件导入
- 自动识别工作表

### 2. 项目看板
- 访问：`/views/dashboard.html`
- 可视化项目进度
- 支持多视图切换

### 3. 人力配置
- 访问：`/views/manpower-config.html`
- 配置各基地人力
- 自动计算负荷

### 4. API 文档
- 访问：`http://localhost:3004/api-docs`
- Swagger UI 界面

## 🔌 API 端点

### 健康检查
```bash
curl http://localhost:3004/health
```

### 登录
```bash
curl -X POST http://localhost:3004/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin-001","password":"123456"}'
```

### 获取项目列表
```bash
curl http://localhost:3004/api/projects
```

## 🐛 常见问题

### 端口被占用
```bash
# 修改端口
set PORT=3005
npm start
```

### 数据库重置
```bash
# 备份后删除 data/db.json，重启会自动创建
```

## 📁 项目结构
```
├── data/
│   └── db.json          # JSON 数据库
├── public/              # 静态文件
│   ├── views/           # HTML 页面
│   └── js/              # 前端脚本
├── src/
│   ├── routes/          # API 路由
│   ├── services/        # 业务逻辑
│   └── models/          # 数据库模型
└── tests/               # 测试文件
```

## 🧪 运行测试
```bash
npm test              # 运行所有测试
npm run test:coverage # 覆盖率报告
```

## 📞 技术支持
- API 文档：http://localhost:3004/api-docs
- 健康检查：http://localhost:3004/health
