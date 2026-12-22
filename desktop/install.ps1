param(
    [string]$Executable = (Join-Path $PSScriptRoot "dist\VoiceType-Windows.exe"),
    [switch]$DesktopShortcut
)

$ErrorActionPreference = "Stop"
$source = (Resolve-Path -LiteralPath $Executable).Path
$installDirectory = Join-Path $env:LOCALAPPDATA "Programs\VoiceType"
New-Item -ItemType Directory -Force -Path $installDirectory | Out-Null
$target = Join-Path $installDirectory "VoiceType.exe"
if ($source -ne $target) { Copy-Item -LiteralPath $source -Destination $target -Force }

$shell = New-Object -ComObject WScript.Shell
function New-VoiceTypeShortcut([string]$Folder) {
    $link = $shell.CreateShortcut((Join-Path $Folder "Voice Type.lnk"))
    $link.TargetPath = $target
    $link.WorkingDirectory = $installDirectory
    $link.Description = "Voice Type unlimited voice dictation and typewriter"
    $link.Save()
}

New-VoiceTypeShortcut ([Environment]::GetFolderPath("Programs"))
if ($DesktopShortcut) { New-VoiceTypeShortcut ([Environment]::GetFolderPath("Desktop")) }
Write-Host "Voice Type installed for the current Windows user."
