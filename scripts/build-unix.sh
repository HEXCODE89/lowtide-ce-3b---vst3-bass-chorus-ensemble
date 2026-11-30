#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONFIG="${1:-Release}"
INSTALL="${2:-}"

OS="$(uname -s)"
if [[ "$OS" == "Darwin" ]]; then
    BUILD_DIR="$REPO_ROOT/build/macos-universal"
    echo "=== Configuring LowTide CE-3B (macOS Universal / $CONFIG) ==="
    cmake -S "$REPO_ROOT" -B "$BUILD_DIR" \
        -DCMAKE_BUILD_TYPE="$CONFIG" \
        -DCMAKE_OSX_ARCHITECTURES="arm64;x86_64" \
        -DCMAKE_OSX_DEPLOYMENT_TARGET="11.0" \
        -DLOWTIDE_BUILD_TESTS=ON
else
    BUILD_DIR="$REPO_ROOT/build/linux-release"
    echo "=== Configuring LowTide CE-3B (Linux / $CONFIG) ==="
    cmake -S "$REPO_ROOT" -B "$BUILD_DIR" \
        -DCMAKE_BUILD_TYPE="$CONFIG" \
        -DLOWTIDE_BUILD_TESTS=ON
fi

echo "=== Building VST3 & Standalone ($CONFIG) ==="
cmake --build "$BUILD_DIR" --config "$CONFIG" --parallel

echo "=== Running DSP Verification Tests ==="
ctest --test-dir "$BUILD_DIR" -C "$CONFIG" --output-on-failure

ARTEFACTS="$BUILD_DIR/LowTideCE3B_artefacts/$CONFIG"
if [[ ! -d "$ARTEFACTS" ]]; then
    ARTEFACTS="$BUILD_DIR/LowTideCE3B_artefacts"
fi

echo ""
echo "Build succeeded! Artefacts in: $ARTEFACTS"

if [[ "$INSTALL" == "--install" ]]; then
    if [[ "$OS" == "Darwin" ]]; then
        mkdir -p "$HOME/Library/Audio/Plug-Ins/VST3" "$HOME/Library/Audio/Plug-Ins/Components"
        cp -R "$ARTEFACTS/VST3/LowTide CE-3B.vst3" "$HOME/Library/Audio/Plug-Ins/VST3/"
        if [[ -d "$ARTEFACTS/AU/LowTide CE-3B.component" ]]; then
            cp -R "$ARTEFACTS/AU/LowTide CE-3B.component" "$HOME/Library/Audio/Plug-Ins/Components/"
        fi
        echo "Installed VST3 & AU into ~/Library/Audio/Plug-Ins/"
    else
        mkdir -p "$HOME/.vst3"
        cp -R "$ARTEFACTS/VST3/LowTide CE-3B.vst3" "$HOME/.vst3/"
        echo "Installed VST3 into ~/.vst3/"
    fi
fi
