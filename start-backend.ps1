# Start the RiskBridge FastAPI backend (no Docker required)
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location (Join-Path $root "backend")
$env:PYTHONPATH = "src"
& (Join-Path $root "backend\.venv\Scripts\python.exe") -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
