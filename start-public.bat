@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul
title Public Access Launcher

echo ==========================================
echo   Capacity Planning - Public Access
echo ==========================================
echo.

node -v >nul 2>&1
if errorlevel 1 (
    echo [Error] Node.js not found!
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [Info] Installing dependencies...
    npm install
    if errorlevel 1 (
        echo [Error] Install failed!
        pause
        exit /b 1
    )
)

if not exist "data" mkdir data
if not exist "uploads" mkdir uploads

for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3004') do (
    echo [Info] Killing old process PID: %%a
    taskkill /F /PID %%a >nul 2>&1
    timeout /t 2 /nobreak >nul
)

echo [1/3] Starting backend (port 3004)...
start "Backend" cmd /c "cd /d %~dp0 && npm start"
timeout /t 6 /nobreak >nul
echo     Backend started
echo.

echo [2/3] Starting Cloudflare tunnel...
echo     Creating public URL, please wait...
echo.

set "tunnel_log=%TEMP%\cftunnel_%RANDOM%.log"
set "url_file=%TEMP%\cfurl_%RANDOM%.txt"
start "Tunnel" cmd /c "npx cloudflared tunnel --url http://localhost:3004 ^> %tunnel_log% 2^>^&1"

:: Wait for URL
powershell -NoProfile -Command "while ($true) { Start-Sleep 2; try { $c = Get-Content '%tunnel_log%' -ErrorAction SilentlyContinue; $m = $c | Select-String 'https://[a-z0-9-]+\.trycloudflare\.com'; if ($m) { $m.Matches.Value.Trim() | Out-File '%url_file%' -Encoding utf8; break } } catch {} }"

if not exist "%url_file%" (
    echo [Error] Failed to get public URL
    pause
    exit /b 1
)

set /p public_url=<%url_file%

echo ==========================================
echo   Public Access Ready!
echo ==========================================
echo.
echo Public URL:
echo   %public_url%
echo.
echo Local URL:
echo   http://localhost:3004
echo.
echo Press any key to copy URL to clipboard...
pause >nul

echo %public_url% | clip
echo Copied!
pause

:: Cleanup
del "%url_file%" >nul 2>&1