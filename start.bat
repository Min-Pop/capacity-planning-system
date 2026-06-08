@echo off
chcp 65001 >nul
title 产能规划与人力匹配系统

echo ==========================================
echo   产能规划与人力匹配系统 v2.0
echo ==========================================
echo.

:: 检查Node.js
node -v >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到Node.js！
    echo.
    echo 请按以下步骤安装：
    echo 1. 访问 https://nodejs.org/
    echo 2. 下载 LTS 版本（推荐 18.x 或 20.x）
    echo 3. 运行安装程序
    echo 4. 重新运行此脚本
    echo.
    pause
    exit /b 1
)

echo [检查] Node.js 已安装
node -v
echo.

:: 检查node_modules
if not exist "node_modules" (
    echo [提示] 首次运行，正在安装依赖...
    echo 这可能需要几分钟，请耐心等待...
    echo.
    
    npm install
    
    if errorlevel 1 (
        echo.
        echo [错误] 依赖安装失败！
        echo 请检查网络连接或 npm 配置
        pause
        exit /b 1
    )
    
    echo.
    echo [成功] 依赖安装完成！
    echo.
)

:: 初始化数据库目录
if not exist "data" (
    mkdir data
    echo [提示] 创建数据目录
)

if not exist "uploads" (
    mkdir uploads
    echo [提示] 创建上传目录
)

:: 启动服务器
echo ==========================================
echo [启动] 正在启动服务器...
echo.
echo 访问地址：
echo   - 数据看板：http://localhost:3004
echo   - 数据导入：http://localhost:3004/import
echo   - 人力配置：http://localhost:3004/manpower-config
echo.
echo 按 Ctrl+C 停止服务器
echo ==========================================
echo.

npm start

:: 如果启动失败
if errorlevel 1 (
    echo.
    echo [错误] 服务器启动失败！
    echo 请检查：
    echo 1. 端口 3004 是否被占用
    echo 2. 数据库文件是否正常
    echo.
    pause
)

:: 提示公网访问方式
echo.
echo 如需公网访问，请运行 start-public.bat
echo.
