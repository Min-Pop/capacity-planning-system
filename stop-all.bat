@echo off
chcp 65001 >nul
title 产能规划系统 - 停止服务

echo ============================================
echo   产能规划系统 - 停止所有服务
echo ============================================
echo.

:: 停止占用 3004 端口的进程
echo [*] 查找并停止后端服务 (端口: 3004)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3004') do (
    echo     终止进程ID: %%a
    taskkill /F /PID %%a >nul 2>&1
)
echo     ✓ 后端服务已停止
echo.

:: 停止占用 5173 端口的进程（前端 Vite）
echo [*] 查找并停止前端服务 (端口: 5173)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5173') do (
    echo     终止进程ID: %%a
    taskkill /F /PID %%a >nul 2>&1
)
echo     ✓ 前端服务已停止
echo.

:: 清理 Node 进程（可选）
echo [*] 清理其他 Node 进程...
taskkill /F /IM node.exe >nul 2>&1
echo     ✓ Node 进程已清理
echo.

echo ============================================
echo   所有服务已停止
echo ============================================
echo.
pause
