@echo off
title Grace Touch Massage Server
cd /d "%~dp0"
set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
echo ========================================================
echo    Grace Touch Massage - Local Development Server
echo ========================================================
echo.
echo Starting server on http://localhost:3000 ...
echo Press Ctrl+C in this window to stop the server anytime.
echo.
node src/server.js
pause
