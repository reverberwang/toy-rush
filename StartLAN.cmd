@echo off
setlocal
cd /d "%~dp0"
set "NODE=%~dp0runtime\node.exe"
if not exist "%NODE%" set "NODE=node.exe"
"%NODE%" server\control.js start
if errorlevel 1 (
  echo Could not start TOY RUSH. Check Node.js and TCP port 8790.
  pause
  exit /b 1
)
start "" "http://127.0.0.1:8790/#lan"
