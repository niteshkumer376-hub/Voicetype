# Voice-type Windows Automated Installer (Founder Nitish)
$ErrorActionPreference = "Stop"

Write-Host "=== Voice-type Windows Setup ===" -ForegroundColor Green
$target = Join-Path $env:USERPROFILE "Voice-type"
$repoUrl = "https://github.com/niteshkumer376-hub/Voicetype.git"
$zipUrl = "https://codeload.github.com/niteshkumer376-hub/Voicetype/zip/refs/heads/main"

if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    Write-Error "Python 3.11+ is required. Install from https://www.python.org/downloads/"
}

if (Get-Command git -ErrorAction SilentlyContinue) {
    if (Test-Path (Join-Path $target ".git")) {
        Write-Host "Updating existing folder at $target..."
        Push-Location $target
        git pull --ff-only
        Pop-Location
    } else {
        if (Test-Path $target) { Remove-Item $target -Recurse -Force }
        Write-Host "Cloning Voice-type repository to $target..."
        git clone $repoUrl $target
    }
} else {
    Write-Host "Downloading Voice-type package to $target..."
    $tmpZip = Join-Path $env:TEMP "voicetype-main.zip"
    $tmpExtract = Join-Path $env:TEMP "voicetype-extract"
    Invoke-WebRequest -Uri $zipUrl -OutFile $tmpZip
    if (Test-Path $tmpExtract) { Remove-Item $tmpExtract -Recurse -Force }
    Expand-Archive -Path $tmpZip -DestinationPath $tmpExtract -Force
    $extractedRoot = Get-ChildItem $tmpExtract -Directory | Select-Object -First 1
    if (Test-Path $target) { Remove-Item $target -Recurse -Force }
    Move-Item $extractedRoot.FullName $target
    Remove-Item $tmpZip -Force -ErrorAction SilentlyContinue
    Remove-Item $tmpExtract -Recurse -Force -ErrorAction SilentlyContinue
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
