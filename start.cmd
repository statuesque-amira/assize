@echo off
cd /d "%~dp0"
start "" /min cmd /c "timeout /t 2 >nul & start http://localhost:4177"
node server.js
pause
