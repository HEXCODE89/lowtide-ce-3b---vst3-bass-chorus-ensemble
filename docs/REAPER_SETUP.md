# Launching LowTide CE-3B in REAPER (and Other VST3 DAWs)

This guide walks through installing, scanning, and using **LowTide CE-3B — VST3 Bass Chorus Ensemble** inside **Cockos REAPER 7.x** (as well as Ableton Live, Cubase, Studio One, FL Studio, and Logic Pro).

---

## 0. Option A: Instant Install via ReaPack (Recommended for REAPER)

If you use [ReaPack](https://reapack.com/), you can install the **64-bit JSFX** version (identical LR4 + Dual-BBD DSP engine & interactive stompbox GUI) and the **Quick Insert ReaScript** directly inside REAPER:

1. Open **REAPER** → **Extensions → ReaPack → Import repositories...**
2. Paste the raw `index.xml` URL from your GitHub repository:
   ```text
   https://raw.githubusercontent.com/HEXCODE89/lowtide-ce-3b---vst3-bass-chorus-ensemble/main/index.xml
   ```
3. Go to **Extensions → ReaPack → Browse packages**, search `LowTide CE-3B`, mark both packages for install, and click **Apply**.
4. Insert **`JS: LowTide CE-3B Bass Chorus Ensemble`** on any bass track, or bind the Action **`LowTide CE-3B - Insert on Selected Tracks`** to a shortcut/toolbar button.

> **Tip:** To regenerate `index.xml` locally after bumping `@version` / `version:` tags, run:
> ```bash
> gem install reapack-index
> reapack-index --strict
> ```
> Or push to `main` on GitHub to let `.github/workflows/reapack-index.yml` run `reapack-index --strict --commit` automatically.

---

## 1. Option B: Install the Native VST3 Bundle

After running the build script (`.\scripts\build-windows.ps1` on Windows or `./scripts/build-unix.sh` on macOS/Linux):

### Windows (x64)
Run the installer script:
```powershell
.\scripts\install-vst3-windows.ps1
```
This copies `LowTide CE-3B.vst3` into:
- **System-wide (default):** `C:\Program Files\Common Files\VST3\LowTide CE-3B.vst3`
- **Per-user (no admin required):** `%LOCALAPPDATA%\Programs\Common\VST3\LowTide CE-3B.vst3` (pass `-UserLocal`)

### macOS (Universal arm64 + x86_64)
```bash
./scripts/build-unix.sh Release --install
```
Installs:
- VST3: `~/Library/Audio/Plug-Ins/VST3/LowTide CE-3B.vst3`
- Audio Unit (AU): `~/Library/Audio/Plug-Ins/Components/LowTide CE-3B.component`

### Linux (x64)
```bash
./scripts/build-unix.sh Release --install
```
Installs:
- VST3: `~/.vst3/LowTide CE-3B.vst3`

---

## 2. Scan & Load in REAPER

1. Open **REAPER**.
2. Press `Ctrl+P` (Windows/Linux) or `Cmd+,` (macOS) to open **Preferences**.
3. Go to **Plug-ins → VST**.
4. Confirm your VST3 folder is listed in the VST plug-in paths (REAPER includes `C:\Program Files\Common Files\VST3` by default on Windows).
5. Click **Re-scan → Re-scan VST paths for new/modified plug-ins**.
6. On any Bass track, click the **FX** button, search for **`LowTide CE-3B`**, and insert **`VST3: LowTide CE-3B (HGTech)`**.

---

## 3. REAPER-Specific Features & Workflow Tips

- **64-Bit Double Precision (`kSample64`):** LowTide CE-3B processes natively at 64-bit floating point to match REAPER's internal 64-bit mixing engine with zero truncation.
- **Zero-Latency Live Tracking:** Reports `0` samples latency (`getLatencySamples() == 0`) so you can arm your bass track with input monitoring ON and play through the pedal with zero added latency.
- **Bidirectional Bypass (`kIsBypass`):** Clicking the pedal's hinged rubber footswitch (or pressing `Space`) syncs directly with REAPER's FX window bypass checkbox and toggles the red **CHECK** LED.
- **Embedded TCP / MCP Mini-Knobs:** In REAPER's FX window, click **Param → FX parameter list → Show in track controls** to pin `E. Level`, `Low Filter`, `Rate`, and `Depth` directly onto your Track/Mixer Control Panel.
- **Factory Presets:** Use REAPER's top preset dropdown in the FX window to switch between 6 calibrated presets:
  1. *Classic CE-3B Ensemble*
  2. *80s Post-Punk Picked*
  3. *5-String Sub Anchor* (180 Hz Low Filter)
  4. *Deep Dimension Shimmer*
  5. *Fretless Liquid Sing*
  6. *Tight Mono Club Punch*
- **Mono Compatibility Check:** Click the **◄ OUTPUT B** legend on the pedal chassis to toggle between **Stereo A/B (Inv)** widening and **Mono Sum**, or click REAPER's Master Track **Mono** button to verify your sub-bass (< `Low Filter`) stays 100% locked dead-center with zero cancellation.

---

## 4. Controls Quick Reference

| Control | Function | Ergonomics |
| :--- | :--- | :--- |
| **E. LEVEL** | High-band wet ensemble mix (`-inf` to `0 dB`) | Vertical drag, `Shift` for 6x fine control, double-click to reset |
| **LOW FILTER** | 24 dB/oct LR4 sub-bass crossover (`60–280 Hz`, default `120 Hz`) | Keeps sub-bass below cutoff unmodulated & mono |
| **RATE** | Dual-LFO sweep speed (`0.15–6.00 Hz`) | Exponential taper; CHECK LED breathes subtly with primary LFO |
| **DEPTH** | Dual-BBD excursion (`±0.40` to `±5.20 ms`) | Also tracks clock-coupled anti-aliasing warmth filter |
| **OUTPUT B** | Click silkscreen legend to toggle `STEREO ON` / `MONO SUM` | Cyan indicator on left jack when Stereo A/B is active |
| **CLASSIC / DIMENSION** | Click voicing badge on mid-deck | Switches between Classic CE-3B and Deep Dimension cross-modulation |
| **Footswitch** | Click rubber treadle or press `Space` | Clickless 10 ms buffered bypass synced with DAW bypass |
