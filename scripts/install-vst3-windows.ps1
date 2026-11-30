<#
.SYNOPSIS
    Installs the built LowTide CE-3B.vst3 bundle to the Windows VST3 folder so REAPER and other DAWs can scan and load it.
.PARAMETER Config
    Build configuration to install: Release (default) or Debug.
.PARAMETER UserLocal
    Install to %LOCALAPPDATA%\Programs\Common\VST3 (no Administrator prompt required) instead of C:\Program Files\Common Files\VST3.
#>
param(
    [ValidateSet("Release", "Debug")]
    [string]$Config = "Release",
    [switch]$UserLocal
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$SourceVst3 = Join-Path $RepoRoot "build\windows-msvc\LowTideCE3B_artefacts\$Config\VST3\LowTide CE-3B.vst3"

if (-not (Test-Path $SourceVst3)) {
    throw "Built VST3 bundle not found at: $SourceVst3`nRun .\scripts\build-windows.ps1 first."
}

$SystemDir = Join-Path $env:CommonProgramFiles "VST3"
$UserDir   = Join-Path $env:LOCALAPPDATA "Programs\Common\VST3"

$TargetRoot = if ($UserLocal) { $UserDir } else { $SystemDir }

if (-not (Test-Path $TargetRoot)) {
    New-Item -ItemType Directory -Path $TargetRoot -Force | Out-Null
}

$TargetVst3 = Join-Path $TargetRoot "LowTide CE-3B.vst3"

try {
    if (Test-Path $TargetVst3) {
        Remove-Item -Recurse -Force $TargetVst3
    }
    Copy-Item -Recurse -Force $SourceVst3 $TargetVst3
    Write-Host "Installed LowTide CE-3B.vst3 to: $TargetVst3" -ForegroundColor Green
    Write-Host "Next step in REAPER: Preferences -> Plug-ins -> VST -> Re-scan (or restart REAPER), then insert 'VST3: LowTide CE-3B (HGTech)'." -ForegroundColor Cyan
}
catch [System.UnauthorizedAccessException] {
    Write-Warning "Administrator privileges are required to write to $SystemDir."
    Write-Host "Falling back to per-user VST3 folder: $UserDir" -ForegroundColor Yellow
    if (-not (Test-Path $UserDir)) {
        New-Item -ItemType Directory -Path $UserDir -Force | Out-Null
    }
    $FallbackTarget = Join-Path $UserDir "LowTide CE-3B.vst3"
    if (Test-Path $FallbackTarget) {
        Remove-Item -Recurse -Force $FallbackTarget
    }
    Copy-Item -Recurse -Force $SourceVst3 $FallbackTarget
    Write-Host "Installed LowTide CE-3B.vst3 to: $FallbackTarget" -ForegroundColor Green
    Write-Host "Note: REAPER scans %LOCALAPPDATA%\Programs\Common\VST3 automatically (or add it in Preferences -> Plug-ins -> VST)." -ForegroundColor Cyan
}
