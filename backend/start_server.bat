@echo off
cd /d c:\Users\D3F4U1T\Desktop\event-app\backend
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
