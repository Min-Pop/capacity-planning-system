@echo off
chcp 65001 >nul
title 产能规划系统 - 开发环境启动器

echo ============================================
echo   产能规划与人力匹配看板系统 - 开发启动器
echo ============================================
echo.

:: 检查端口占用
echo [1/4] 检查端口 3004...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3004') do (
    echo     发现端口被占用，进程ID: %%a，正在终止...
    taskkill /F /PID %%a >nul 2>&1
    timeout /t 1 /nobreak >nul
)
echo     ✓ 端口 3004 已就绪
echo.

:: 启动后端
echo [2/4] 启动后端服务 (端口: 3004)...
start "后端服务" cmd /c "cd /d %~dp0 && npm start"
timeout /t 3 /nobreak >nul
echo     ✓ 后端服务已启动
echo.

:: 启动前端
echo [3/4] 启动前端开发服务器 (端口: 5173)...
start "前端服务" cmd /c "cd /d %~dp0\client && npm run dev"
timeout /t 3 /nobreak >nul
echo     ✓ 前端服务已启动
echo.

:: 等待服务就绪
echo [4/4] 等待服务启动...
timeout /t 3 /nobreak >nul

echo ============================================
echo   启动完成！
echo ============================================
echo.
echo 访问地址:
echo   - 前端界面: http://localhost:5173
echo   - 后端API:  http://localhost:3004
echo.
echo 常用功能:
echo   - 数据导入: http://localhost:5173/import
echo   - 项目列表: http://localhost:5173/projects
echo   - 产能看板: http://localhost:5173/dashboard
echo.
echo 按任意键打开浏览器...
pause >nul

:: 自动打开浏览器
start http://localhost:5173

echo.
echo 提示: 关闭此窗口不会停止服务，请手动关闭后端/前端窗口
echo.
pause
