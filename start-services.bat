@echo off
chcp 65001 >nul
title Start Services

echo ========================================================================
echo          Cleaning up ports...
echo ========================================================================

REM Using PowerShell to kill processes on ports 8000 and 5173
powershell -Command "$ports = @(8000, 5173); foreach($port in $ports) { $procs = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique; foreach($p in $procs) { Stop-Process -Id $p -Force -ErrorAction SilentlyContinue } }"

timeout /t 2 /nobreak >nul
echo Done!
echo.
echo ========================================================================
echo          Starting Backend and Frontend Services
echo ========================================================================
echo.

REM Start Backend on port 8000
start "Backend-8000" cmd /k "cd /d D:\anaconda\notebooks\Task2\Task3 && python -m uvicorn backend.app:app --reload --port 8000 --timeout-keep-alive 300"

REM Wait for backend to initialize (takes ~20 seconds to load models)
echo Waiting for backend to initialize...
timeout /t 20 /nobreak >nul

REM Start Frontend
start "Frontend-5173" cmd /k "cd /d D:\anaconda\notebooks\Task2\Task3\rag-chat && npm run dev -- --port 5173"

echo.
echo ========================================================================
echo Started!
echo.
echo Backend:  http://localhost:8000
echo Frontend: http://localhost:5173
echo API Docs: http://localhost:8000/docs
echo.
echo Close the two new windows to stop services.
echo ========================================================================
echo.
pause
