# Build Zodex.exe (Windows x64) from source.
# Usage:  .\build.ps1
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
if (-not (Test-Path "..\assets\zodex-server.js")) {
  throw "assets folder not found at ..\assets"
}
if (-not (Test-Path "..\jailbreaks\jailbreaks1")) {
  throw "jailbreaks folder not found at ..\jailbreaks"
}
python -m pip install -r requirements.txt
python -m PyInstaller --noconfirm --clean --onefile --windowed --name Zodex --icon app.ico --add-data "..\assets;assets" --add-data "..\jailbreaks;jailbreaks" zodex_gui.py
Write-Host "Built: $PSScriptRoot\dist\Zodex.exe"
