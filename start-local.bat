@echo off
REM Chạy website trên máy (Windows). Cần cài Python 3: https://www.python.org/downloads/
cd /d "%~dp0"
echo Dang mo website tai http://localhost:8000  (Ctrl+C de dung)
start "" http://localhost:8000
python -m http.server 8000
