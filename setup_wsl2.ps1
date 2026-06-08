# WSL2 开发环境配置脚本
# 在 WSL2 中运行项目，完全绕过 Windows 加密软件

Write-Host "=== WSL2 开发环境配置 ===" -ForegroundColor Green

# 检查 WSL 是否安装
$wslInstalled = wsl --list --quiet 2>$null
if (-not $wslInstalled) {
    Write-Host "WSL2 未安装，正在安装..." -ForegroundColor Yellow
    wsl --install
    Write-Host "请重启电脑后再次运行此脚本" -ForegroundColor Red
    exit
}

Write-Host "WSL2 已安装" -ForegroundColor Green

# 配置 WSL 默认使用 WSL2
wsl --set-default-version 2

# 检查 Ubuntu 是否安装
$ubuntuInstalled = wsl --list --quiet | Select-String "Ubuntu"
if (-not $ubuntuInstalled) {
    Write-Host "正在安装 Ubuntu..." -ForegroundColor Yellow
    wsl --install -d Ubuntu
    Write-Host "Ubuntu 安装完成，请设置用户名密码后再次运行此脚本" -ForegroundColor Yellow
    exit
}

Write-Host "Ubuntu 已安装" -ForegroundColor Green

# 在 WSL 中设置开发环境
$setupScript = @'
#!/bin/bash
set -e

echo "=== 在 WSL2 中配置开发环境 ==="

# 更新包列表
sudo apt update

# 安装 Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# 验证安装
node --version
npm --version

# 创建项目目录
mkdir -p ~/projects
cd ~/projects

# 克隆项目（从 Windows 复制）
if [ ! -d "WPS-Project" ]; then
    cp -r /mnt/d/WPS-Project .
fi

cd WPS-Project

# 安装依赖
echo "安装后端依赖..."
npm install

echo "安装前端依赖..."
cd client
npm install
npm run build

cd ..

echo "=== 配置完成 ==="
echo "启动命令:"
echo "  cd ~/projects/WPS-Project"
echo "  npm start"
'@

# 将脚本写入 WSL
$setupScript | wsl tee ~/setup_dev.sh > $null
wsl chmod +x ~/setup_dev.sh

Write-Host ""
Write-Host "=== 下一步 ===" -ForegroundColor Cyan
Write-Host "请在 WSL 终端中执行以下命令：" -ForegroundColor White
Write-Host "  wsl" -ForegroundColor Yellow
Write-Host "  bash ~/setup_dev.sh" -ForegroundColor Yellow
Write-Host ""
Write-Host "或者手动复制项目到 WSL：" -ForegroundColor White
Write-Host "  wsl cp -r /mnt/d/WPS-Project ~/projects/" -ForegroundColor Yellow
