# Script untuk menjalankan Backend Server
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Starting Backend Server (Port 8001)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

# Change to backend directory
$backendPath = Join-Path $PSScriptRoot "backend"
Set-Location $backendPath

Write-Host "`nCurrent directory: $backendPath" -ForegroundColor Yellow
Write-Host "Starting Python server...`n" -ForegroundColor Yellow

# Check if Python is available
try {
    $pythonVersion = python --version 2>&1
    Write-Host "Python version: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "ERROR: Python tidak ditemukan!" -ForegroundColor Red
    Write-Host "Pastikan Python sudah terinstall dan ada di PATH" -ForegroundColor Red
    pause
    exit 1
}

# Check if server.py exists
if (-not (Test-Path "server.py")) {
    Write-Host "ERROR: server.py tidak ditemukan di $backendPath" -ForegroundColor Red
    pause
    exit 1
}

# Try to activate virtual environment (if exists)
if (Test-Path "venv\Scripts\Activate.ps1") {
    Write-Host "Activating virtual environment..." -ForegroundColor Yellow
    & "venv\Scripts\Activate.ps1"
}

# Start the server
Write-Host "`nStarting backend server on http://localhost:8001" -ForegroundColor Green
Write-Host "Press Ctrl+C to stop the server`n" -ForegroundColor Yellow

python server.py

