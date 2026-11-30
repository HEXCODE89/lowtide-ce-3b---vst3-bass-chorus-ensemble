Import to Reaper: https://raw.githubusercontent.com/HEXCODE89/lowtide-ce-3b---vst3-bass-chorus-ensemble/main/index.xml 

# LowTide CE-3B — VST3 Bass Chorus Ensemble

A native **C++20 / JUCE 8 VST3, Audio Unit (AU), and Standalone** bass chorus ensemble plugin engineered for **REAPER** and modern DAWs — paired with an interactive Web Audio prototype.

Modeled after the classic light-blue Boss Bass Chorus Ensemble lineage, **LowTide CE-3B** isolates sub-bass energy via a phase-coherent **24 dB/oct Linkwitz-Riley (LR4) crossover** so low fundamentals (`30–120 Hz`) stay locked dead-center in mono while upper harmonics shimmer through a **64-bit dual-voice MN3007 analog BBD ensemble engine**.

---

## Features

- **Native Formats:** VST3 (Windows / macOS / Linux), Audio Unit / AU (macOS), and Standalone desktop app.
- **64-Bit Double Precision DSP (`kSample64`):** Matches REAPER's 64-bit mixing engine natively with **0 samples latency** and zero audio-thread heap allocations.
- **LR4 24 dB/oct Low Filter (`60–280 Hz`):** Keeps sub-bass untouched, unmodulated, and mono-coherent (> +0.99 correlation).
- **Dual-Voice Analog BBD Ensemble:** Opposing capacitor-rounded triangle primary LFO + asynchronous secondary drift LFO, 4-point Hermite fractional delay interpolation, clock-coupled anti-aliasing warmth filter, and JFET/NE570 asymmetric saturation.
- **Hardware Stereo Widening & Voicings:** Toggle **Output B** (`Stereo A/B Inverted` vs `Mono Sum`) and **Voicing** (`Classic CE-3B` vs `Deep Dimension`).
- **Photorealistic Resizable Stompbox UI:** Scalable HiDPI (`100%–200%`) Boss-style compact pedal with 24-flute knobs, LFO-breathing ruby `CHECK` LED, and bidirectional `kIsBypass` footswitch sync.
- **6 Factory Presets** & Automated C++ DSP QA Verification Suite.

---

## Quick Start: Launch in REAPER

### Option A: 1-Click Install via ReaPack (JSFX + Companion Action)

This repository follows the official [ReaPack Packaging Specification](https://github.com/cfillion/reapack-index/wiki/Packaging-Documentation) and ships both a zero-dependency **64-bit JSFX effect** (`Effects/LowTide CE-3B Bass Chorus Ensemble.jsfx` with interactive stompbox `@gfx` UI) and a **Quick Insert ReaScript** (`ReaScripts/LowTide CE-3B - Insert on Selected Tracks.lua`).

1. In **REAPER**, go to **Extensions → ReaPack → Import repositories...**
2. Paste your repository's raw `index.xml` URL:
   ```text
   https://raw.githubusercontent.com/HEXCODE89/lowtide-ce-3b---vst3-bass-chorus-ensemble/main/index.xml
   ```
3. Open **Extensions → ReaPack → Browse packages**, search for **`LowTide CE-3B`**, right-click → **Install**, and click **Apply**.
4. Insert **`JS: LowTide CE-3B Bass Chorus Ensemble`** on any bass track (or run the installed Action **`LowTide CE-3B - Insert on Selected Tracks`**).

> **Maintaining `index.xml`:** Pushing changes to `Effects/` or `Scripts/` automatically runs `.github/workflows/reapack-index.yml` (`reapack-index --strict --commit`) to keep `index.xml` updated with exact commit hashes and download URLs.

---

### Option B: Build & Install Native VST3 / AU / Standalone

### Prerequisites
- **CMake 3.22+**
- **Git** (CMake automatically fetches JUCE 8.0.9 via `FetchContent`, or pass `-DJUCE_DIR=/path/to/JUCE`)
- **Compiler:**
  - Windows: Visual Studio 2022 (or Build Tools 2022) with *Desktop development with C++*
  - macOS: Xcode 14+
  - Linux: GCC 11+ / Clang 14+ and JUCE X11/ALSA/FreeType dev packages

### Windows (PowerShell)
```powershell
# 1. Build VST3, Standalone, and run DSP verification tests
.\scripts\build-windows.ps1

# 2. Install LowTide CE-3B.vst3 to C:\Program Files\Common Files\VST3 (or use -UserLocal)
.\scripts\install-vst3-windows.ps1
```

### macOS & Linux
```bash
# Build VST3 (+ AU on macOS), Standalone, run DSP tests, and install to user plugin folder
chmod +x scripts/build-unix.sh
./scripts/build-unix.sh Release --install
```

### Launch in REAPER
1. Open REAPER → **Preferences → Plug-ins → VST → Re-scan**.
2. Insert **`VST3: LowTide CE-3B (HGTech)`** on any bass track.
3. See [docs/REAPER_SETUP.md](docs/REAPER_SETUP.md) for TCP/MCP embedded controls, mono-check, and preset tips.

---

## Repository Structure

```text
├── index.xml                        # ReaPack repository index (auto-updated by reapack-index CI)
├── .reapack-index.conf              # reapack-index configuration (scans Effects/ and ReaScripts/)
├── Effects/
│   └── LowTide CE-3B Bass Chorus Ensemble.jsfx  # 64-bit ReaPack JSFX + interactive stompbox @gfx UI
├── ReaScripts/
│   └── LowTide CE-3B - Insert on Selected Tracks.lua  # ReaPack Action List script
├── CMakeLists.txt                   # JUCE 8 CMake build (VST3, AU, Standalone, DSP Tests)
├── CMakePresets.json                # Cross-platform CMake presets (Windows/macOS/Linux)
├── plugin/
│   ├── source/
│   │   ├── Parameters.h             # VST3 parameter layout, tapers, & 6 factory presets
│   │   ├── PluginProcessor.h/.cpp   # 64-bit JUCE AudioProcessor with kIsBypass sync
│   │   ├── dsp/
│   │   │   ├── LR4Crossover.h       # 64-bit TPT SVF 24 dB/oct Linkwitz-Riley crossover
│   │   │   ├── RoundedTriangleLFO.h # Capacitor-rounded triangle + asynchronous drift LFO
│   │   │   ├── AnalogBBDLine.h      # 4-point Hermite BBD delay + clock-coupled LPF
│   │   │   └── BassChorusDSP.h      # Complete zero-latency dual-voice BBD engine
│   │   └── ui/
│   │       ├── PedalLookAndFeel.h   # 24-flute Boss knob & brushed-cap vector renderer
│   │       ├── StompboxComponents.h # Interactive knobs & spring-loaded footswitch treadle
│   │       └── PluginEditor.h/.cpp  # Resizable photorealistic CE-3B stompbox editor
│   └── tests/
│       └── DSPVerificationTests.cpp # Automated C++ QA suite (Sub-bass phase, Null, Stereo)
├── scripts/
│   ├── build-windows.ps1            # Windows x64 build & test runner
│   ├── install-vst3-windows.ps1     # Installs .vst3 bundle for REAPER / Windows DAWs
│   └── build-unix.sh                # macOS Universal & Linux build/install script
├── .github/workflows/build-vst3.yml # CI matrix building Windows, macOS, and Linux artefacts
├── docs/REAPER_SETUP.md             # Complete REAPER 7.x setup & workflow guide
└── src/                             # Interactive React / Web Audio browser prototype
```

---

## Interactive Web Preview (Optional)

The repository also includes the original React + Web Audio browser prototype:
```bash
npm install
npm run dev
```

---

## License

MIT — Created by [hgtech.info](https://hgtech.info).
