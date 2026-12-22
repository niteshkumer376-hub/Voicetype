@echo off
title Voice-type Desktop Setup ^& Launcher
cd /d "%~dp0"

echo [Voice-type] Checking Python environment...
where python >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: Python 3.11+ not found. Download from https://www.python.org/downloads/
    pause
    exit /b 1
)

if not exist ".venv\Scripts\python.exe" (
    echo [Voice-type] Creating virtual environment...
    python -m venv .venv
)

echo [Voice-type] Installing/updating desktop dependencies...
.venv\Scripts\python.exe -m pip install --upgrade pip >nul
.venv\Scripts\python.exe -m pip install -r requirements.txt

echo [Voice-type] Launching Voice-type Desktop...
.venv\Scripts\python.exe voice_type_desktop.py
if %errorlevel% neq 0 pause
