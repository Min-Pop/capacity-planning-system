# 安全漏洞修复指南

## 🔴 P0 级安全问题已修复

### 1. ✅ 密码哈希（已修复）
**文件**: `src/services/auth/password.js`
- 使用 bcrypt 替代自定义哈希
- 强制要求 JWT_SECRET 环境变量
- 密码最小长度验证

### 2. ✅ 登录验证（已修复）
**文件**: `src/services/auth/core.js`
- 使用异步密码验证

### 3. ✅ 密码管理（已修复）
**文件**: `src/services/auth/management.js`, `import.js`
- 所有密码操作改为异步

---

## 🔧 需要你在解密环境中完成的操作

### 步骤 1: 设置环境变量

在 Windows PowerShell 中执行：
```powershell
# 生成随机密钥
$secret = node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# 设置环境变量（当前会话）
$env:JWT_SECRET = $secret

# 永久设置（添加到系统环境变量）
[Environment]::SetEnvironmentVariable("JWT_SECRET", $secret, "User")
```

验证设置：
```powershell
$env:JWT_SECRET
```

---

### 步骤 2: 验证修复

在项目根目录执行：
```bash
node fix_security_issues.js
```

应该输出：
```
✓ bcrypt 已安装
✓ 密码模块已使用 bcrypt
```

---

### 步骤 3: 测试登录功能

启动服务并测试：
```bash
npm start
```

在另一个终端测试登录：
```bash
curl -X POST http://localhost:3004/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"123456"}'
```

---

## 🛡️ 其他需要手动修复的安全问题

### 4. API 路由鉴权（需手动添加）

为以下路由添加 `authMiddleware`：

**文件**: `src/routes/api.js`
```javascript
// 在文件顶部导入
const { authMiddleware } = require('../middleware/auth');

// 为敏感路由添加鉴权
router.get('/projects', authMiddleware, asyncHandler(async (req, res) => {
    // 原有代码
}));

router.get('/users', authMiddleware, asyncHandler(async (req, res) => {
    // 原有代码
}));
```

**需要添加鉴权的路由**：
- `/api/projects` - 项目列表
- `/api/users` - 用户列表  
- `/api/import/*` - 导入功能
- `/api/dashboard/*` - 看板数据
- `/api/chart/*` - 图表数据

---

### 5. XSS 漏洞修复

检查所有使用 `innerHTML` 的地方，替换为 `textContent`：

**文件**: `public/views/*.html`
```javascript
// 不安全的代码
element.innerHTML = userInput;

// 安全的代码
element.textContent = userInput;
```

---

### 6. Token 存储安全

**当前**: 存储在 localStorage
**建议**: 改为 httpOnly Cookie

**后端修改** (`src/routes/auth.js`):
```javascript
// 登录成功后设置 cookie
res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24小时
});
```

**前端修改** (`client/src/stores/auth.js`):
```javascript
// 移除 localStorage 存储
// Token 会自动通过 Cookie 发送
```

---

## 📝 修复清单

| 问题 | 状态 | 操作 |
|------|------|------|
| 密码哈希使用 bcrypt | ✅ 已修复 | 自动 |
| JWT 密钥环境变量 | ✅ 已修复 | 需设置环境变量 |
| 登录验证异步化 | ✅ 已修复 | 自动 |
| API 路由鉴权 | ⏳ 待完成 | 手动添加 authMiddleware |
| XSS 漏洞 | ⏳ 待完成 | 替换 innerHTML |
| Token 存储 | ⏳ 待完成 | 改为 httpOnly Cookie |

---

## 🚀 立即执行

在 **VS Code 终端** 或 **WSL2** 中执行：

```bash
# 1. 设置环境变量
export JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")
echo "JWT_SECRET: $JWT_SECRET"

# 2. 验证修复
node fix_security_issues.js

# 3. 启动服务
npm start
```

---

## ❓ 遇到问题？

如果 bcrypt 安装失败：
```bash
# Windows
npm install bcrypt --build-from-source

# 或使用 bcryptjs（纯 JavaScript，无需编译）
npm uninstall bcrypt
npm install bcryptjs
```

然后修改 `src/services/auth/password.js`:
```javascript
const bcrypt = require('bcryptjs');  // 改为 bcryptjs
```
