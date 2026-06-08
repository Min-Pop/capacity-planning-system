# VS Code Remote + 阿里云服务器开发指南

## 步骤 1: 安装 VS Code 扩展

打开 VS Code，安装以下扩展：
- **Remote - SSH** (Microsoft 官方)
- **Remote Development** (扩展包)

## 步骤 2: 配置 SSH 连接

### 2.1 生成 SSH 密钥（如果还没有）
```bash
# 在本地 PowerShell 或 Git Bash 中执行
ssh-keygen -t ed25519 -C "your-email@example.com"
# 一直回车使用默认路径
```

### 2.2 复制公钥到服务器
```bash
# 替换为你的服务器 IP
ssh-copy-id root@你的服务器IP

# 如果没有 ssh-copy-id，手动复制
cat ~/.ssh/id_ed25519.pub | ssh root@你的服务器IP "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"
```

### 2.3 测试连接
```bash
ssh root@你的服务器IP
# 应该无需密码直接登录
```

## 步骤 3: VS Code 连接远程服务器

### 方法 1: 使用命令面板
1. 按 `Ctrl+Shift+P`
2. 输入 `Remote-SSH: Connect to Host...`
3. 输入 `root@你的服务器IP`
4. 选择 Linux 系统
5. 等待连接成功（首次需要安装 VS Code Server）

### 方法 2: 配置文件
按 `Ctrl+Shift+P` → `Remote-SSH: Open SSH Configuration File`

添加：
```
Host aliyun-dev
    HostName 你的服务器IP
    User root
    IdentityFile ~/.ssh/id_ed25519
    ForwardAgent yes
```

然后直接点击连接 `aliyun-dev`

## 步骤 4: 在远程服务器上开发项目

### 4.1 克隆项目
```bash
# 在 VS Code 远程终端中
cd /var/www
git clone https://github.com/your-repo/WPS-Project.git
cd WPS-Project
```

### 4.2 或使用 SFTP 上传现有代码
在 VS Code 中安装 **SFTP** 扩展，配置自动同步。

### 4.3 安装依赖并运行
```bash
# 后端依赖
npm install

# 前端依赖
cd client
npm install
npm run build
cd ..

# 启动服务
npm start
```

## 步骤 5: 访问应用

### 端口转发（推荐）
VS Code 会自动转发端口：
- 本地访问 `http://localhost:3004` → 远程服务器 3004 端口
- 本地访问 `http://localhost:5173` → 远程服务器 5173 端口

### 或直接访问公网 IP
```
http://你的服务器IP:3004
```

## 优势

✅ **完全绕过本地加密软件** - 所有文件都在云端
✅ **随时随地开发** - 换电脑只需安装 VS Code
✅ **数据安全** - 阿里云自动备份
✅ **性能更好** - 服务器构建速度快
✅ **团队协作** - 多人可共享服务器

## 费用参考

| 配置 | 月费 | 说明 |
|------|------|------|
| 阿里云 ECS 2核4G | ~30元 | 足够开发 |
| 阿里云轻量应用服务器 | ~50元 | 含流量包 |
| 腾讯云/华为云类似 | ~30-50元 | 新用户首年更便宜 |

## 常见问题

### Q: 服务器在国内，GitHub 访问慢？
A: 配置 Git 代理或改用 Gitee 镜像

### Q: 如何保持服务后台运行？
A: 使用 PM2: `pm2 start src/app.js --name "capacity-api"`

### Q: 如何自动部署？
A: 配置 GitHub Actions + 服务器 Webhook
