@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

:: 设置变量
set "BACKUP_DIR=backups"
set "DB_FILE=data\db.json"
set "TIMESTAMP=%date:~0,4%%date:~5,2%%date:~8,2%_%time:~0,2%%time:~3,2%%time:~6,2%"
set "TIMESTAMP=!TIMESTAMP: =0!"
set "BACKUP_FILE=%BACKUP_DIR%\db_backup_!TIMESTAMP!.json"

:: 创建备份目录
if not exist "%BACKUP_DIR%" (
    mkdir "%BACKUP_DIR%"
)

:: 检查数据库文件
if not exist "%DB_FILE%" (
    echo [错误] 数据库文件不存在：%DB_FILE%
    exit /b 1
)

:: 执行备份
copy "%DB_FILE%" "%BACKUP_FILE%" >nul

if errorlevel 1 (
    echo [错误] 备份失败！
    exit /b 1
) else (
    echo [成功] 数据库已备份到：%BACKUP_FILE%
)

:: 保留最近10个备份
echo [清理] 保留最近10个备份文件...
for /f "skip=10 delims=" %%a in ('dir /b /o-d "%BACKUP_DIR%\db_backup_*.json" 2^>nul') do (
    del "%BACKUP_DIR%\%%a" >nul 2>&1
)

echo [完成] 备份操作完成
