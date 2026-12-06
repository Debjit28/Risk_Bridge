# Build once, then start RiskBridge in production mode (fastest, cleanest).
# Close any windows started by start.cmd before running this.
$root = $PSScriptRoot

function Test-Port([int]$port) {
    $c = New-Object Net.Sockets.TcpClient
    try { $c.Connect("127.0.0.1", $port); return $true } catch { return $false } finally { $c.Close() }
}

if ((Test-Port 8000) -or (Test-Port 3000)) {
    Write-Host "A server is already running on port 8000 or 3000."
    Write-Host "Close the start.cmd windows first, then run present.cmd again."
    exit 1
}

Write-Host "Building production frontend..."
Push-Location (Join-Path $root "client\risk_bridge")
Get-Content (Join-Path $root ".env") | ForEach-Object {
    if ($_ -match '^\s*([A-Z0-9_]+)=(.*)$') { Set-Item -Path "env:$($Matches[1])" -Value $Matches[2] }
}
$env:BACKEND_URL = "http://127.0.0.1:8000"
& npm.cmd run build
$buildCode = $LASTEXITCODE
Pop-Location
if ($buildCode -ne 0) { throw "Frontend build failed" }

Start-Process powershell -ArgumentList @("-NoExit", "-ExecutionPolicy", "Bypass", "-File", (Join-Path $root "start-backend.ps1"))
Start-Process powershell -ArgumentList @("-NoExit", "-ExecutionPolicy", "Bypass", "-File", (Join-Path $root "start-frontend-prod.ps1"))

Write-Host ""
Write-Host "RiskBridge is starting in production mode:"
Write-Host "  App:      http://localhost:3000"
Write-Host "  API docs: http://localhost:8000/docs"
Write-Host "Keep both windows open; press Ctrl+C in each to stop."
