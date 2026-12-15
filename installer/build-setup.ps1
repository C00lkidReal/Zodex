# Builds the native full-app Zodex Desktop Setup wizard (C# WinForms).
# It embeds the full-app ZIP as a .NET resource; no Python/PyInstaller and no
# Python at runtime or build time.
#
# Usage:
#   .\build-setup.ps1 -Zip "D:\path\to\Zodex-Desktop-v2.0.0-win64.zip"
# Output: installer\dist\Zodex-Setup-v2.0.0-win64.exe
param(
    [Parameter(Mandatory = $true)]
    [string]$Zip
)
$ErrorActionPreference = 'Stop'
if (-not (Test-Path $Zip)) { throw "Payload ZIP not found: $Zip" }
$Zip = (Resolve-Path $Zip).Path

$cscCandidates = @(
    (Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'),
    (Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe')
)
$csc = $cscCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $csc) { throw 'csc.exe (.NET Framework 4.x) not found' }

$dist = Join-Path $PSScriptRoot 'dist'
if (-not (Test-Path $dist)) { New-Item -ItemType Directory -Path $dist -Force | Out-Null }
$out = Join-Path $dist 'Zodex-Setup-v2.0.0-win64.exe'
if (Test-Path $out) { Remove-Item $out -Force }

$icon = Join-Path $PSScriptRoot 'app.ico'
$iconPng = Join-Path $PSScriptRoot 'appicon.png'
$argsList = @(
    '/nologo', '/target:winexe', '/platform:anycpu', '/optimize+',
    "/win32icon:$icon", "/out:$out",
    '/r:System.dll', '/r:System.Core.dll', '/r:System.Windows.Forms.dll', '/r:System.Drawing.dll',
    '/r:System.IO.Compression.dll', '/r:System.IO.Compression.FileSystem.dll',
    "/resource:$icon,Zodex.app.ico",
    "/resource:$iconPng,Zodex.app.png",
    "/resource:$Zip,Zodex.app.zip",
    (Join-Path $PSScriptRoot 'WizardUi.cs'),
    (Join-Path $PSScriptRoot 'ZodexSetupEngine.cs'),
    (Join-Path $PSScriptRoot 'ZodexSetupWizard.cs')
)
& $csc $argsList
if ($LASTEXITCODE -ne 0) { throw "csc failed with exit code $LASTEXITCODE" }
Write-Host "Built: $out ($((Get-Item $out).Length) bytes, native C# full-app setup wizard)"
