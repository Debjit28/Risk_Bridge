# Start the RiskBridge frontend in production mode
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
foreach ($line in Get-Content (Join-Path $root ".env")) {
    if ($line -match '^\s*([A-Z0-9_]+)=(.*)$') {
        Set-Item -Path "env:$($Matches[1])" -Value $Matches[2]
    }
}
$env:BACKEND_URL = "http://127.0.0.1:8000"
Set-Location (Join-Path $root "client\risk_bridge")
& npm.cmd run start
