@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo FinanzaPro necesita Node.js. Instalalo desde https://nodejs.org y vuelve a abrir este archivo.
  pause
  exit /b 1
)
call npm start
pause
