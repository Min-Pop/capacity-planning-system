# Git 仓库初始化指南

## 快速设置（5分钟完成）

### 第一步：在 GitHub 创建仓库

1. 打开 https://github.com/new
2. 填写信息：
   - Repository name: `capacity-planning-system`
   - Description: 产能规划与人力匹配看板系统
   - 选择 **Private**（私有）
   - **不要**勾选 "Add a README file"
3. 点击 **Create repository**

### 第二步：初始化本地仓库并推送

在项目文件夹中打开命令行，执行：

```bash
# 进入项目目录
cd d:\wps-1-portable

# 初始化 Git 仓库
git init

# 添加所有文件
git add .

# 提交
git commit -m "初始提交：产能规划系统 v2.0"

# 添加远程仓库（替换为你的仓库地址）
git remote add origin https://github.com/你的用户名/capacity-planning-system.git

# 推送代码
git push -u origin main
```

### 第三步：在新电脑获取代码

```bash
# 克隆仓库
git clone https://github.com/你的用户名/capacity-planning-system.git

# 进入目录
cd capacity-planning-system

# 安装依赖并启动
npm install
npm start
```

---

## 日常使用命令

### 推送更新（开发电脑）

```bash
# 查看修改的文件
git status

# 添加所有修改
git add .

# 提交修改
git commit -m "更新说明：修复了xxx"

# 推送到 GitHub
git push
```

### 获取更新（新电脑）

```bash
# 拉取最新代码
git pull

# 如果依赖有更新，重新安装
npm install

# 启动
npm start
```

---

## 分支管理（可选）

```bash
# 创建开发分支
git checkout -b dev

# 切换到主分支
git checkout main

# 合并开发分支到主分支
git merge dev
```

---

## 常见问题

### Q: 提示 "fatal: not a git repository"？

A: 你没有在 Git 仓库目录中，先执行 `git init`

### Q: 推送时提示权限错误？

A: 需要配置 GitHub 认证：
```bash
# 方式1：使用 HTTPS + Token
git remote set-url origin https://你的Token@github.com/用户名/仓库名.git

# 方式2：使用 SSH（推荐）
git remote set-url origin git@github.com:用户名/仓库名.git
```

### Q: 如何忽略某些文件不提交？

A: 已配置 `.gitignore` 文件，会自动忽略：
- node_modules/
- data/*.db
- uploads/
- .env

---

## 完成！

设置完成后，你的代码就安全地存储在 GitHub 上了，可以随时随地在新电脑上获取。
