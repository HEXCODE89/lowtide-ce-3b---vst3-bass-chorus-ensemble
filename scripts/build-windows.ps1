<#
.SYNOPSIS
    Builds LowTide CE-3B (VST3, Standalone, and DSP Verification Tests) on Windows x64 using CMake + Visual Studio 2022.
.PARAMETER Config
    Build configuration: Release (default) or Debug.
.PARAMETER Install
    If specified, installs the built LowTide CE-3B.vst3 bundle after building.
#>
param(
    [ValidateSet("Release", "Debug")]
    [string]$Config = "Release",
    [switch]$Install
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$EffectiveRoot = $RepoRoot
$TempJunction = $null

# MSBuild / cmd.exe can mangle non-ASCII characters (e.g., em-dash) in custom build rules.
# If the repository path contains non-ASCII characters, use a transparent ASCII directory junction.
if ($RepoRoot -match '[^\x20-\x7E]') {
    $TempJunction = Join-Path $env:TEMP "lowtide-ce-3b-build-link"
    if (Test-Path $TempJunction) {
        cmd /c rmdir "$TempJunction" 2>$null | Out-Null
    }
    cmd /c mklink /J "$TempJunction" "$RepoRoot" | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to create ASCII build junction at $TempJunction"
    }
    $EffectiveRoot = $TempJunction
    Write-Host "Note: Using ASCII junction '$TempJunction' for MSBuild compatibility." -ForegroundColor DarkGray
}

try {
    $BuildDir = Join-Path $EffectiveRoot "build\windows-msvc"

    # Reuse already-fetched JUCE if present
    $ExtraArgs = @()
    $CachedJuce = Join-Path $BuildDir "_deps\juce-src"
    if (Test-Path (Join-Path $CachedJuce "CMakeLists.txt")) {
        $ExtraArgs += "-DJUCE_DIR=$CachedJuce"
    }

    Write-Host "=== Configuring LowTide CE-3B (Windows x64 / $Config) ===" -ForegroundColor Cyan
    cmake -S $EffectiveRoot -B $BuildDir -G "Visual Studio 17 2022" -A x64 -DLOWTIDE_BUILD_TESTS=ON @ExtraArgs
    if ($LASTEXITCODE -ne 0) { throw "CMake configure failed with exit code $LASTEXITCODE" }

    Write-Host "=== Building VST3, Standalone, and DSP Tests ($Config) ===" -ForegroundColor Cyan
    cmake --build $BuildDir --config $Config --parallel
    if ($LASTEXITCODE -ne 0) { throw "CMake build failed with exit code $LASTEXITCODE" }

    Write-Host "=== Running Automated DSP Verification Tests ===" -ForegroundColor Cyan
    ctest --test-dir $BuildDir -C $Config --output-on-failure --verbose
    if ($LASTEXITCODE -ne 0) { throw "DSP Verification Tests failed with exit code $LASTEXITCODE" }

    $Vst3Path = Join-Path $RepoRoot "build\windows-msvc\LowTideCE3B_artefacts\$Config\VST3\LowTide CE-3B.vst3"
    $ExePath  = Join-Path $RepoRoot "build\windows-msvc\LowTideCE3B_artefacts\$Config\Standalone\LowTide CE-3B.exe"

    Write-Host ""
    Write-Host "Build & DSP verification succeeded!" -ForegroundColor Green
    Write-Host "  VST3 Bundle: $Vst3Path"
    Write-Host "  Standalone:  $ExePath"

    if ($Install) {
        & (Join-Path $PSScriptRoot "install-vst3-windows.ps1") -Config $Config
    }
}
finally {
    if ($TempJunction -and (Test-Path $TempJunction)) {
        cmd /c rmdir "$TempJunction" 2>$null | Out-Null
    }
}
