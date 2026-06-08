@echo off
chcp 65001 >nul
echo ==========================================
echo WSL2 项目设置脚本
echo ==========================================
echo.

echo [1] 正在复制项目到 WSL2（不受加密影响）...
wsl mkdir -p ~/projects
wsl cp -r /mnt/d/WPS-Project ~/projects/
if %errorlevel% neq 0 (
    echo 复制失败，尝试使用 robocopy...
    robocopy D:\WPS-Project \\wsl$\Ubuntu\home\%USERNAME%\projects\WPS-Project /E /NFL /NDL /NJH /NJS
)

echo.
echo [2] 进入 WSL2 并安装依赖...
wsl bash -c "
cd ~/projects/WPS-Project
echo '安装后端依赖...'
npm install --silent 2>&1 | tail -5
echo '安装前端依赖...'
cd client
npm install --silent 2>&1 | tail -5
echo '构建前端...'
npm run build 2>&1 | tail -10
"

echo.
echo ==========================================
echo 设置完成！
echo ==========================================
echo.
echo 启动服务命令:
echo   wsl
echo   cd ~/projects/WPS-Project
echo   npm start
echo.
pause
