@echo off
chcp 65001 > nul
cd /d "%~dp0"
echo ================================================
echo   K-BUDGET 전사 예산 및 손익 분석 시스템 실행
echo ================================================
echo.
start "" http://localhost:5173/
call npm.cmd run dev -- --port 5173 --host
pause
