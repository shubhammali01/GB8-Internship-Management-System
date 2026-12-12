@echo off
setlocal enabledelayedexpansion

:: Always operate relative to project root regardless of caller working directory
set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"
cd /d "%ROOT_DIR%"

echo ==========================================================
echo    GB8 INTERNSHIP MANAGEMENT SYSTEM - LOCAL MYSQL STARTUP
echo ==========================================================
echo.

:: 1. Validate Python Virtual Environment & Core Files
echo [1/7] Checking Python virtual environment and project files...
if not exist "%ROOT_DIR%\.venv\Scripts\python.exe" (
    echo [ERROR] Virtual environment not found at .venv\Scripts\python.exe
    echo         Create it with: py -3.12 -m venv .venv
    echo         Then install:   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
    pause
    exit /b 1
)
if not exist "%ROOT_DIR%\app.py" (
    echo [ERROR] Entrypoint app.py is missing.
    pause
    exit /b 1
)
if not exist "%ROOT_DIR%\.env" (
    echo [ERROR] Root .env configuration file is missing.
    echo         Copy .env.example to .env and configure USE_MYSQL=1 and MySQL credentials.
    pause
    exit /b 1
)
if not exist "%ROOT_DIR%\frontend\package.json" (
    echo [ERROR] frontend\package.json is missing.
    pause
    exit /b 1
)

if not exist "%ROOT_DIR%\logs" mkdir "%ROOT_DIR%\logs"
if not exist "%ROOT_DIR%\storage\uploads\documents" mkdir "%ROOT_DIR%\storage\uploads\documents"
if not exist "%ROOT_DIR%\storage\uploads\images" mkdir "%ROOT_DIR%\storage\uploads\images"
if not exist "%ROOT_DIR%\storage\uploads\certificates" mkdir "%ROOT_DIR%\storage\uploads\certificates"
if not exist "%ROOT_DIR%\storage\uploads\other" mkdir "%ROOT_DIR%\storage\uploads\other"
if not exist "%ROOT_DIR%\storage\backups" mkdir "%ROOT_DIR%\storage\backups"

:: 2. Check & Start MySQL80 Windows Service
echo [2/7] Checking MySQL80 Windows service...
sc query MySQL80 >nul 2>&1
if !errorlevel! neq 0 (
    echo [ERROR] Windows service "MySQL80" was not found.
    echo         Ensure MySQL 8.0 is installed as service MySQL80.
    pause
    exit /b 1
)

sc query MySQL80 | findstr /C:"RUNNING" >nul 2>&1
if !errorlevel! neq 0 (
    echo [INFO] MySQL80 is stopped. Attempting to start MySQL80...
    net start MySQL80 >nul 2>&1
    if !errorlevel! neq 0 (
        echo [ERROR] Failed to start MySQL80 service.
        echo         Try running this terminal as Administrator or start MySQL80 in services.msc.
        pause
        exit /b 1
    )
    echo [OK] MySQL80 service started.
) else (
    echo [OK] MySQL80 service is already running.
)

:: 3. Wait for MySQL on Port 3306
echo [3/7] Waiting for MySQL on 127.0.0.1:3306...
set /a mysql_attempts=0
set MYSQL_PORT_OK=0
:wait_mysql_port
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "try { $c = New-Object System.Net.Sockets.TcpClient('127.0.0.1', 3306); $c.Close(); exit 0 } catch { exit 1 }"
if !errorlevel! equ 0 (
    set MYSQL_PORT_OK=1
) else (
    set /a mysql_attempts+=1
    if !mysql_attempts! lss 15 (
        timeout /t 1 /nobreak >nul
        goto wait_mysql_port
    )
)
if !MYSQL_PORT_OK! neq 1 (
    echo [ERROR] MySQL did not respond on 127.0.0.1:3306 within 15 seconds.
    pause
    exit /b 1
)
echo [OK] MySQL port 3306 is reachable.

:: 4. Verify Application MySQL Database Connection (No Password Exposure)
echo [4/7] Verifying connection to internship_management database...
"%ROOT_DIR%\.venv\Scripts\python.exe" -c "from backend.app import app; from backend.database.db import detect_engine, get_db; eng = detect_engine(force_refresh=True); assert eng == 'mysql', f'Expected mysql engine, got {eng}'; app.app_context().push(); conn = get_db(); cur = conn.cursor(); cur.execute('SELECT DATABASE() AS db'); row = cur.fetchone(); print('[OK] Connected to MySQL database:', row['db'])"
if !errorlevel! neq 0 (
    echo [ERROR] Application failed to connect to MySQL database.
    echo         Verify USE_MYSQL=1 and MYSQL_* settings in .env without exposing secrets.
    pause
    exit /b 1
)

:: 5. Check Occupied Ports Before Starting Servers
echo [5/7] Checking ports 5000 and 5173...
netstat -ano | findstr /R /C:":5000 " | findstr /C:"LISTENING" >nul 2>&1
if !errorlevel! equ 0 (
    echo [ERROR] Port 5000 is already in use!
    echo         Stop the existing backend process before running start_gb8.bat to avoid duplicate servers.
    pause
    exit /b 1
)
netstat -ano | findstr /R /C:":5173 " | findstr /C:"LISTENING" >nul 2>&1
if !errorlevel! equ 0 (
    echo [ERROR] Port 5173 is already in use!
    echo         Stop the existing frontend process before running start_gb8.bat to avoid duplicate servers.
    pause
    exit /b 1
)

:: 6. Start Flask Backend and Wait for /api/health
echo [6/7] Starting Flask backend on 127.0.0.1:5000...
start "GB8 Backend API (Port 5000)" powershell -NoExit -ExecutionPolicy Bypass -Command ^
    "Set-Location '%ROOT_DIR%'; & '%ROOT_DIR%\.venv\Scripts\python.exe' -u app.py 2>&1 | Tee-Object -FilePath '%ROOT_DIR%\logs\backend.log'"

set /a be_attempts=0
set BACKEND_HEALTHY=0
:wait_backend
timeout /t 1 /nobreak >nul
set /a be_attempts+=1
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "try { $r = Invoke-RestMethod -Uri 'http://127.0.0.1:5000/api/health' -TimeoutSec 2; if ($r.status -eq 'healthy' -and $r.engine -eq 'mysql') { exit 0 } else { exit 2 } } catch { exit 1 }"
if !errorlevel! equ 0 (
    set BACKEND_HEALTHY=1
) else (
    if !be_attempts! lss 20 goto wait_backend
)
if !BACKEND_HEALTHY! neq 1 (
    echo [ERROR] Flask backend failed health/MySQL check at http://127.0.0.1:5000/api/health.
    echo         Inspect logs\backend.log or the "GB8 Backend API (Port 5000)" window.
    pause
    exit /b 1
)
echo [OK] Backend healthy and connected to MySQL.

:: 7. Install Frontend Deps if Missing, Start Vite, and Wait for 5173
echo [7/7] Starting React/Vite frontend on http://localhost:5173...
if not exist "%ROOT_DIR%\frontend\node_modules" (
    echo [INFO] Installing frontend dependencies...
    pushd "%ROOT_DIR%\frontend"
    call npm install
    if !errorlevel! neq 0 (
        popd
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
    popd
)

start "GB8 Frontend (Port 5173)" powershell -NoExit -ExecutionPolicy Bypass -Command ^
    "Set-Location '%ROOT_DIR%\frontend'; npm run dev -- --port 5173 2>&1 | Tee-Object -FilePath '%ROOT_DIR%\logs\frontend.log'"

set /a fe_attempts=0
set FRONTEND_OK=0
:wait_frontend
timeout /t 1 /nobreak >nul
set /a fe_attempts+=1
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "try { $r = Invoke-WebRequest -Uri 'http://localhost:5173' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }"
if !errorlevel! equ 0 (
    set FRONTEND_OK=1
) else (
    if !fe_attempts! lss 20 goto wait_frontend
)
if !FRONTEND_OK! neq 1 (
    echo [ERROR] Frontend did not respond on http://localhost:5173 within 20 seconds.
    echo         Inspect logs\frontend.log or the "GB8 Frontend (Port 5173)" window.
    pause
    exit /b 1
)
echo [OK] Frontend is live at http://localhost:5173.

:: Open Default Browser
start "" "http://localhost:5173"

echo.
echo ==========================================================
echo    GB8 INTERNSHIP MANAGEMENT SYSTEM - RUNNING
echo ==========================================================
echo   Frontend URL:   http://localhost:5173
echo   Backend API:    http://127.0.0.1:5000
echo   Health Check:   http://127.0.0.1:5000/api/health
echo   Logs:           logs\backend.log  and  logs\frontend.log
echo.
echo   Press [S] to stop both servers gracefully, or [K] to keep running and exit launcher:
choice /C SK /N /M "Select [S] Stop servers or [K] Keep running: "
if errorlevel 2 goto keep_running

echo [SHUTDOWN] Stopping GB8 Backend and Frontend processes...
taskkill /FI "WINDOWTITLE eq GB8 Backend API (Port 5000)*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq GB8 Frontend (Port 5173)*" /T /F >nul 2>&1
echo [OK] Servers stopped cleanly.
goto end

:keep_running
echo [INFO] Servers remain running in their separate windows.
echo        To stop later, close those windows or run:
echo        taskkill /FI "WINDOWTITLE eq GB8 Backend API (Port 5000)*" /T /F
echo        taskkill /FI "WINDOWTITLE eq GB8 Frontend (Port 5173)*" /T /F

:end
endlocal
