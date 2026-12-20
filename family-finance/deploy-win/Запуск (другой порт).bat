@echo off
chcp 65001 >nul
set /p PORT=Enter port (default 8080): 
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-server.ps1" -Port %PORT%
pause
