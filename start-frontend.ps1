# Script untuk menjalankan Frontend Server
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Starting Frontend Server (Port 3000)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

# Change to frontend directory
$frontendPath = Join-Path $PSScriptRoot "frontend"
Set-Location $frontendPath

Write-Host "`nCurrent directory: $frontendPath" -ForegroundColor Yellow

# Check if node_modules exists
if (-not (Test-Path "node_modules")) {
    Write-Host "`nnode_modules tidak ditemukan. Installing dependencies..." -ForegroundColor Yellow
    npm install
}

# Check if npm is available
try {
    $npmVersion = npm --version 2>&1
    Write-Host "NPM version: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "ERROR: NPM tidak ditemukan!" -ForegroundColor Red
    Write-Host "Pastikan Node.js sudah terinstall" -ForegroundColor Red
    pause
    exit 1
}

# Start the frontend server
Write-Host "`nStarting frontend server on http://localhost:3000" -ForegroundColor Green
Write-Host "Press Ctrl+C to stop the server`n" -ForegroundColor Yellow

npm start

