# Voice-type Windows Automated Installer (Founder Nitish)
$ErrorActionPreference = "Stop"

Write-Host "=== Voice-type Windows Setup ===" -ForegroundColor Green
$target = Join-Path $env:USERPROFILE "Voice-type"

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Error "Git is required. Install from https://git-scm.com/download/win"
}
if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    Write-Error "Python 3.11+ is required. Install from https://www.python.org/downloads/"
}

if (Test-Path $target) {
    Write-Host "Updating existing folder at $target..."
    Push-Location $target
    git pull --ff-only
    Pop-Location
} else {
    Write-Host "Cloning Voice-type repository to $target..."
    git clone https://github.com/niteshkumer376-hub/Voice-type.git $target
}

$desktopDir = Join-Path $target "desktop"
Set-Location $desktopDir
if (-not (Test-Path ".venv\Scripts\python.exe")) {
    python -m venv .venv
}
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Write-Host "Voice-type is ready! Starting desktop app..." -ForegroundColor Green
Start-Process -FilePath ".\.venv\Scripts\pythonw.exe" -ArgumentList "voice_type_desktop.py"
