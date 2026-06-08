# VS Code 终端构建指南

## 步骤

### 1. 打开 VS Code
- 按 `Win + R`，输入 `code`，回车
- 或从开始菜单打开 VS Code

### 2. 打开项目
- 文件 → 打开文件夹 → 选择 `D:\WPS-Project`
- 或按 `Ctrl + K Ctrl + O`

### 3. 打开终端
- 终端 → 新建终端 (或按 `` Ctrl + ` ``)

### 4. 在终端中执行以下命令

```bash
# 进入项目目录
cd d:/WPS-Project

# 检查当前文件状态
git status

# 还原被加密的文件
git checkout -- .

# 进入前端目录
cd client

# 清理旧构建
rm -rf dist

# 执行构建
npm run build
```

### 5. 如果构建成功
```bash
# 返回后端目录
cd ..

# 启动服务
npm start
```

## 常见问题

### 如果 git checkout 后文件仍被加密
说明 VS Code 终端也不在白名单中，需要尝试其他方案。

### 如果 npm run build 失败
查看具体错误信息，可能是：
- 依赖未安装：先运行 `npm install`
- 内存不足：关闭其他程序重试
