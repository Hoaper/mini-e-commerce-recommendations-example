# Runs backend (FastAPI) and frontend (Next.js) in separate terminals on Windows
# Usage: right-click -> Run with PowerShell, or: pwsh -File ./run.ps1

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Start-Backend {
    $backendPath = Join-Path $PSScriptRoot 'backend'
    $venvActivate = Join-Path $backendPath 'venv/Scripts/Activate.ps1'
    if (!(Test-Path $venvActivate)) {
        Write-Error "Backend venv not found at $venvActivate. Create it and install requirements.txt first."
    }
    $cmd = @(
        "cd `"$backendPath`"",
        ". `"$venvActivate`"",
        # Ensure uvicorn sees the package
        "$env:PYTHONPATH = `"$backendPath`"",
        "uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"
    ) -join '; '
    Start-Process -FilePath pwsh -ArgumentList @('-NoExit', '-Command', $cmd) -WindowStyle Normal -PassThru | Out-Null
}

function Start-Frontend {
    $frontendPath = Join-Path $PSScriptRoot 'frontend'
    $cmd = @(
        "cd `"$frontendPath`"",
        # NEXT dev server on 3000; API base defaults to http://localhost:8000 in code
        "npm run dev"
    ) -join '; '
    Start-Process -FilePath pwsh -ArgumentList @('-NoExit', '-Command', $cmd) -WindowStyle Normal -PassThru | Out-Null
}

Write-Host "Starting backend on http://localhost:8000 ..." -ForegroundColor Cyan
Start-Backend
Start-Sleep -Seconds 1

Write-Host "Starting frontend on http://localhost:3000 ..." -ForegroundColor Cyan
Start-Frontend

Write-Host "Launched both processes in separate terminals." -ForegroundColor Green

