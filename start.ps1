# Double-click / run this to start RiskBridge locally.
# Opens two windows: backend on port 8000, frontend on port 3000.
$root = $PSScriptRoot

function Test-Port([int]$port) {
    $c = New-Object Net.Sockets.TcpClient
    try { $c.Connect("127.0.0.1", $port); return $true } catch { return $false } finally { $c.Close() }
}

if (Test-Port 8000) {
    Write-Host "Backend already running on port 8000 - skipping."
} else {
    Start-Process powershell -ArgumentList @("-NoExit", "-ExecutionPolicy", "Bypass", "-File", (Join-Path $root "start-backend.ps1"))
    Write-Host "Backend starting on http://localhost:8000 ..."
}

if (Test-Port 3000) {
    Write-Host "Frontend already running on port 3000 - skipping."
} else {
    Start-Process powershell -ArgumentList @("-NoExit", "-ExecutionPolicy", "Bypass", "-File", (Join-Path $root "start-frontend.ps1"))
    Write-Host "Frontend starting on http://localhost:3000 ..."
}

Write-Host ""
Write-Host "Landing page:  http://localhost:3000"
Write-Host "Demo dashboard: http://localhost:3000/dashboard"
Write-Host "API docs:       http://localhost:8000/docs"
Write-Host ""
Write-Host "Keep both windows open. Close them (or press Ctrl+C) to stop the app."
