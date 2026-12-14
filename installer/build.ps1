# Build Zodex.exe (Windows x64) from source.
# Usage:  .\build.ps1
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
python -m pip install -r requirements.txt
python -m PyInstaller --noconfirm --onefile --windowed --name Zodex --icon app.ico --add-data "assets;assets" zodex_gui.py
Write-Host "Built: $PSScriptRoot\dist\Zodex.exe"