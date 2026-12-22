@echo off
title KANORA — Academic AI Companion
echo Starting KANORA Backend (FastAPI on http://127.0.0.1:8000)...
start "KANORA Backend" cmd /k "cd /d %~dp0backend && python -m uvicorn main:app --host 127.0.0.1 --port 8000"
timeout /t 2 /nobreak >nul
echo Starting KANORA Frontend (Vite on http://127.0.0.1:5173)...
start "KANORA Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 3 /nobreak >nul
start http://127.0.0.1:5173
