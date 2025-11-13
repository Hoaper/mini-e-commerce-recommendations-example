param(
    [string]$Port = "8000",
    [string]$ApiHost = "http://localhost"
)

$ErrorActionPreference = "Stop"

function Write-Step($msg) {
    Write-Host "==> $msg" -ForegroundColor Cyan
}

$repoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $repoRoot

$backendDir = Join-Path $repoRoot "backend"
$perfDir = Join-Path $backendDir "perf"
$venvPython = Join-Path $backendDir ".venv\Scripts\python.exe"
$baseUrl = "$ApiHost`:$Port"
$reportsDir = Join-Path $repoRoot "reports"
if (-not (Test-Path $reportsDir)) { New-Item -ItemType Directory -Path $reportsDir | Out-Null }

try {
    Write-Step "Ensuring virtual environment exists"
    if (-not (Test-Path $venvPython)) {
        Set-Location $backendDir
        python -m venv .venv
        Set-Location $repoRoot
    }

    Write-Step "Installing backend dependencies"
    & $venvPython -m pip install --upgrade pip
    & $venvPython -m pip install -r (Join-Path $backendDir "requirements.txt")
    & $venvPython -m pip install -r (Join-Path $backendDir "requirements-test.txt")

    Write-Step "Starting backend server (uvicorn)"
    # Reduce Mongo connection timeout so startup doesn't hang if MongoDB is down
    if (-not $env:MONGODB_URI -or -not ($env:MONGODB_URI -match "serverSelectionTimeoutMS")) {
        $env:MONGODB_URI = "mongodb://localhost:27017/?serverSelectionTimeoutMS=2000"
    }

    # Launch uvicorn via venv executable and capture logs
    $uvicornExe = Join-Path $backendDir ".venv\Scripts\uvicorn.exe"
    $logsDir = Join-Path $repoRoot "logs"
    if (-not (Test-Path $logsDir)) { New-Item -ItemType Directory -Path $logsDir | Out-Null }
    $outLog = Join-Path $logsDir "uvicorn-out.log"
    $errLog = Join-Path $logsDir "uvicorn-err.log"
    if (Test-Path $outLog) { Remove-Item $outLog -Force }
    if (Test-Path $errLog) { Remove-Item $errLog -Force }
    $proc = Start-Process -FilePath $uvicornExe `
        -ArgumentList @("app.main:app","--host","0.0.0.0","--port",$Port) `
        -WorkingDirectory $backendDir `
        -RedirectStandardOutput $outLog `
        -RedirectStandardError $errLog `
        -PassThru `
        -WindowStyle Hidden

    Write-Step "Waiting for backend to become healthy at $baseUrl/health"
    $healthy = $false
    # Build list of candidate health URLs (handle IPv4/IPv6 localhost differences)
    $healthUrls = @("$baseUrl/health")
    if ($baseUrl -match "^http://localhost(:\d+)?$") {
        $healthUrls += $baseUrl.Replace("localhost","127.0.0.1") + "/health"
    }
    for ($i = 0; $i -lt 200; $i++) {
        Start-Sleep -Milliseconds 500
        foreach ($u in $healthUrls) {
            try {
                $resp = Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 5 -MaximumRedirection 0
                if ($resp.StatusCode -eq 200) {
                    $healthy = $true
                    Write-Host "Backend is healthy (200) at $u. Continuing..." -ForegroundColor DarkGreen
                    break
                }
            } catch {
                # keep trying other URLs / retries
            }
        }
        if ($healthy) { break }

        if ($i % 10 -eq 0) {
            Write-Host ("... still waiting for 200 from /health ({0}/200)" -f $i) -ForegroundColor DarkGray
        }
        if ($proc.HasExited) {
            Write-Host "Backend process exited unexpectedly. Dumping last logs:" -ForegroundColor Yellow
            if (Test-Path $outLog) {
                Write-Host "---- uvicorn stdout (tail) ----" -ForegroundColor DarkGray
                Get-Content $outLog -Tail 200 | Write-Host
            }
            if (Test-Path $errLog) {
                Write-Host "---- uvicorn stderr (tail) ----" -ForegroundColor DarkGray
                Get-Content $errLog -Tail 200 | Write-Host
            }
            throw "Backend process exited unexpectedly."
        }
    }
    if (-not $healthy) {
        throw "Backend did not become healthy (no 200 from /health) in time."
    }

    Write-Step "Running API/unit tests (pytest backend/tests)"
    Push-Location $backendDir
    & $venvPython -m pytest "tests" --junitxml (Join-Path $reportsDir "pytest-api.xml") -q
    Pop-Location

    Write-Step "Running Selenium Swagger UI smoke tests"
    $env:BACKEND_BASE_URL = $baseUrl
    Push-Location $backendDir
    & $venvPython -m pytest "selenium_tests" --junitxml (Join-Path $reportsDir "pytest-selenium.xml") -q
    Pop-Location

    Write-Step "Running short Locust load test (headless 50 users, 30s)"
    Set-Location $perfDir
    & $venvPython -m locust -f "locustfile.py" --headless -u 50 -r 5 -t 30s --host $baseUrl --csv="locust_report"
    Set-Location $repoRoot

    Write-Step "Generating DOCX report"
    $ts = Get-Date -Format "yyyyMMdd-HHmmss"
    $docxOut = Join-Path $repoRoot ("docs\testing-report-{0}.docx" -f $ts)
    & $venvPython (Join-Path $backendDir "scripts\generate_report.py") `
        --api-xml (Join-Path $reportsDir "pytest-api.xml") `
        --selenium-xml (Join-Path $reportsDir "pytest-selenium.xml") `
        --locust-stats (Join-Path $perfDir "locust_report_stats.csv") `
        --locust-exc (Join-Path $perfDir "locust_report_exceptions.csv") `
        --output $docxOut

    Write-Step "All tests completed successfully."
    Write-Host "JUnit XML: $(Join-Path $reportsDir 'pytest-api.xml'), $(Join-Path $reportsDir 'pytest-selenium.xml')" -ForegroundColor Green
    Write-Host "Locust CSV: backend\perf\locust_report_*.csv" -ForegroundColor Green
    Write-Host ("DOCX report: {0}" -f $docxOut) -ForegroundColor Green
} finally {
    if ($proc -and -not $proc.HasExited) {
        Write-Step "Stopping backend server"
        try { $proc.Kill() } catch {}
    }
}


