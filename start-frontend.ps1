# Start the RiskBridge Next.js frontend (no Docker required)
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

# Load environment variables from .env (for Neon Auth public URL)
foreach ($line in Get-Content (Join-Path $root ".env")) {
    if ($line -match '^\s*([A-Z0-9_]+)=(.*)$') {
        Set-Item -Path "env:$($Matches[1])" -Value $Matches[2]
    }
}

# Point the frontend's /api proxy at the local backend instead of the Docker hostname
$env:BACKEND_URL = "http://127.0.0.1:8000"

Set-Location (Join-Path $root "client\risk_bridge")
& npm.cmd run dev
