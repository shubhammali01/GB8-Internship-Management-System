@echo off
setlocal enabledelayedexpansion

:: Switch to script's directory (project root)
cd /d "%~dp0"

echo ==========================================================
echo    GB8 INTERNSHIP MANAGEMENT SYSTEM - STARTUP
echo ==========================================================
echo.

:: 1. Validate Python Virtual Environment
echo [1/5] Checking Python virtual environment...
if not exist ".venv\Scripts\python.exe" (
    echo [ERROR] Virtual environment not found at .venv\Scripts\python.exe
    echo.
    echo Please create the virtual environment first:
    echo   py -3.12 -m venv .venv
    echo.
    echo Then install required packages:
    echo   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
    echo.
    pause
    exit /b 1
)

:: 2. Validate Required Project Files and Directories
echo [2/5] Validating core application structure...
if not exist "app.py" (
    echo [ERROR] Root entrypoint app.py is missing!
    pause
    exit /b 1
)
if not exist "config.py" (
    echo [ERROR] Core configuration config.py is missing!
    pause
    exit /b 1
)
if not exist "frontend\package.json" (
    echo [ERROR] Frontend project structure is missing!
    pause
    exit /b 1
)

:: Ensure storage and data directories exist
if not exist "data" mkdir "data"
if not exist "storage\uploads\documents" mkdir "storage\uploads\documents"
if not exist "storage\uploads\images" mkdir "storage\uploads\images"
if not exist "storage\uploads\certificates" mkdir "storage\uploads\certificates"
if not exist "storage\uploads\other" mkdir "storage\uploads\other"
if not exist "storage\backups" mkdir "storage\backups"

:: 3. Check and Start Backend
echo [3/5] Checking backend API on port 5000...
netstat -ano | findstr /R /C:":5000 " | findstr /C:"LISTENING" >nul 2>&1
if !errorlevel! equ 0 (
    echo [INFO] Backend is already listening on port 5000.
) else (
    echo [INFO] Launching backend server process...
    start "GB8 Backend API (Port 5000)" cmd /k "cd /d "%~dp0" && .venv\Scripts\python.exe app.py"
    
    echo [INFO] Waiting for backend readiness check at http://127.0.0.1:5000/api/health...
    set /a attempts=0
    set BACKEND_HEALTHY=0
    
    :health_loop
    timeout /t 1 /nobreak >nul
    set /a attempts+=1
    
    powershell -NoProfile -ExecutionPolicy Bypass -Command ^
        "try { $res = Invoke-RestMethod -Uri 'http://127.0.0.1:5000/api/health' -TimeoutSec 2; if ($res.status -eq 'healthy') { exit 0 } else { exit 2 } } catch { exit 1 }"
    set RET=!errorlevel!
    
    if !RET! equ 0 (
        set BACKEND_HEALTHY=1
        echo [OK] Backend API is healthy and connected to database.
    ) else (
        if !attempts! lss 15 (
            goto health_loop
        )
    )
    
    if !BACKEND_HEALTHY! neq 1 (
        echo.
        echo [ERROR] Backend failed to respond to health checks within 15 seconds.
        echo Please inspect the "GB8 Backend API" terminal window for Python tracebacks or error messages.
        echo Troubleshooting tips:
        echo   1. Verify your database connection in config.py or data\gb8.db
        echo   2. Run database seeding manually: .\.venv\Scripts\python.exe scripts\seed_demo_data.py
        echo   3. Test backend directly: .\.venv\Scripts\python.exe app.py
        echo.
        pause
        exit /b 1
    )
)

:: 4. Check Frontend Dependencies and Port
echo [4/5] Checking frontend on port 5173...
cd /d "%~dp0\frontend"

if not exist "node_modules" (
    echo [INFO] node_modules not found. Installing frontend dependencies...
    call npm install
    if !errorlevel! neq 0 (
        echo [ERROR] npm install failed. Please inspect npm error logs.
        cd /d "%~dp0"
        pause
        exit /b 1
    )
)

netstat -ano | findstr /R /C:":5173 " | findstr /C:"LISTENING" >nul 2>&1
if !errorlevel! equ 0 (
    echo [INFO] Frontend server is already listening on port 5173.
) else (
    echo [INFO] Launching Vite development server...
    start "GB8 Frontend (Port 5173)" cmd /k "cd /d "%~dp0\frontend" && npm run dev -- --host 127.0.0.1 --port 5173"
    timeout /t 2 /nobreak >nul
)

cd /d "%~dp0"

:: 5. Summary and Links
echo.
echo ==========================================================
echo    GB8 INTERNSHIP MANAGEMENT SYSTEM - RUNNING
echo ==========================================================
echo.
echo   Frontend Application: http://127.0.0.1:5173
echo   Backend REST API:     http://127.0.0.1:5000
echo   Health Check Endpoint: http://127.0.0.1:5000/api/health
echo.
echo   Demo Credentials:
echo     - Student: student@ims.com / Student@123
echo     - Company: company@ims.com / Company@123
echo     - Admin:   admin@ims.com   / Admin@123
echo.
echo   Press any key to close this launcher (servers will keep running in their own windows)...
pause >nul
