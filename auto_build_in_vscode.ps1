# 在 VS Code 终端中自动执行构建的脚本
# 运行方式: 右键 → 使用 PowerShell 运行

Write-Host "=== 尝试在 VS Code 环境中构建 ===" -ForegroundColor Cyan

# 方法1: 尝试通过 VS Code CLI 执行命令
$projectPath = "D:\WPS-Project"
$clientPath = "$projectPath\client"

Write-Host ""
Write-Host "[1] 尝试通过 VS Code CLI 执行构建..." -ForegroundColor Yellow

# 创建临时构建脚本
$buildScript = @"
cd "$clientPath"
git checkout -- ..
npm run build 2>&1
"@

$scriptPath = "$env:TEMP\vscode_build_cmd.ps1"
$buildScript | Out-File -FilePath $scriptPath -Encoding UTF8

# 尝试使用 VS Code CLI 执行（需要 VS Code 1.74+）
try {
    $vsCodePath = (Get-Command code -ErrorAction Stop).Source
    Write-Host "找到 VS Code: $vsCodePath" -ForegroundColor Green
    
    # 尝试在新终端中执行
    & $vsCodePath --folder-uri "file:///$projectPath" --command "workbench.action.terminal.new"
    Start-Sleep -Seconds 2
    
    Write-Host "请在 VS Code 终端中手动执行:" -ForegroundColor Cyan
    Write-Host "  cd client" -ForegroundColor White
    Write-Host "  npm run build" -ForegroundColor White
    
} catch {
    Write-Host "无法自动启动 VS Code 终端" -ForegroundColor Red
    Write-Host "错误: $_" -ForegroundColor Red
}

Write-Host ""
Write-Host "=== 替代方案 ===" -ForegroundColor Cyan
Write-Host "请手动操作:" -ForegroundColor White
Write-Host "1. 打开 VS Code" -ForegroundColor Yellow
Write-Host "2. 按 Ctrl+` 打开终端" -ForegroundColor Yellow  
Write-Host "3. 粘贴以下命令:" -ForegroundColor Yellow
Write-Host ""
Write-Host "cd d:/WPS-Project" -ForegroundColor Green
Write-Host "git checkout -- ." -ForegroundColor Green
Write-Host "cd client" -ForegroundColor Green
Write-Host "npm run build" -ForegroundColor Green

Pause
