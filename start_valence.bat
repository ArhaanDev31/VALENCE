@echo off
title VALENCE / MENISCUS — Studio Launcher
color 0B

echo [1/3] Launching FastAPI Backend (http://127.0.0.1:8000)...
if exist "%~dp0backend\venv\Scripts\activate.bat" (
    start "VALENCE-Backend" cmd /k "cd /d "%~dp0backend" && call venv\Scripts\activate.bat && python -m uvicorn main:app --reload --port 8000"
) else (
    start "VALENCE-Backend" cmd /k "cd /d "%~dp0backend" && python -m uvicorn main:app --reload --port 8000"
)

timeout /t 3 /nobreak >nul

echo [2/3] Launching Vite React Frontend...
start "VALENCE-Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

timeout /t 3 /nobreak >nul
start http://localhost:5173