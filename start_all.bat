@echo off
echo ===================================================
echo   Vitalis AI Disease Detection - Full Stack Launcher
echo ===================================================
echo.
echo Starting Backend on http://127.0.0.1:8000 ...
start "Vitalis AI - Backend (FastAPI)" cmd /k ".\denv\Scripts\python.exe -m uvicorn api_server:app --host 127.0.0.1 --port 8000"

echo Starting Frontend on http://127.0.0.1:5173 ...
cd "Front end"
start "Vitalis AI - Frontend (Vite/React)" cmd /k "npx vite --port 5173 --host 127.0.0.1"

echo.
echo All services launched!
echo - Frontend: http://127.0.0.1:5173
echo - Backend API Docs: http://127.0.0.1:8000/docs
echo ===================================================
pause
