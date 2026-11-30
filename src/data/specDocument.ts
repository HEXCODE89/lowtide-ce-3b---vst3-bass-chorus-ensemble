export interface ParameterSpec {
  id: string;
  name: string;
  vst3Id: string;
  range: string;
  defaultVal: string;
  taper: string;
  smoothing: string;
  automationNotes: string;
}

export interface GuiComponentSpec {
  element: string;
  dimensions: string;
  material: string;
  interaction: string;
}

export interface ReaperQaItem {
  id: string;
  category: string;
  verification: string;
  target: string;
}

export const PARAMETER_SPECS: ParameterSpec[] = [
  {
    id: 'effect_level',
    name: 'E. Level',
    vst3Id: '0x0001',
    range: '0.0% to 100.0% (-inf to 0.0 dB)',
    defaultVal: '62.0% (-4.2 dB)',
    taper: 'Audio Logarithmic (20 dB knee)',
    smoothing: '12 ms exponential',
    automationNotes: 'Controls high-band wet blend only; sub-bass (< f_c) remains at unity.',
  },
  {
    id: 'rate',
    name: 'Rate',
    vst3Id: '0x0002',
    range: '0.15 Hz to 6.00 Hz',
    defaultVal: '0.92 Hz (38%)',
    taper: 'Exponential (40:1 ratio)',
    smoothing: '18 ms exponential',
    automationNotes: 'Maps directly to analog BBD LFO clock sweep frequency; supports REAPER host tempo optional sync.',
  },
  {
    id: 'depth',
    name: 'Depth',
    vst3Id: '0x0003',
    range: '0.0% to 100.0% (±0.35 to ±4.80 ms)',
    defaultVal: '58.0% (±2.93 ms)',
    taper: 'Modified S-Curve (fine low-depth resolution)',
    smoothing: '15 ms exponential',
    automationNotes: 'Modulates MN3007 delay clock sweep excursion and subtle anti-aliasing filter cutoff tracking.',
  },
  {
    id: 'bypass',
    name: 'Bypass (Footswitch)',
    vst3Id: '0x0000 (kIsBypass)',
    range: 'Engaged (0) / Bypassed (1)',
    defaultVal: 'Engaged (0)',
    taper: 'Discrete Boolean (Step = 1)',
    smoothing: '10 ms equal-power crossfade',
    automationNotes: 'Marked Steinberg::Vst::ParameterInfo::kIsBypass so REAPER FX chain bypass syncs bidirectionally.',
  },
  {
    id: 'crossover_hz',
    name: 'Low Crossover (Trim)',
    vst3Id: '0x0004',
    range: '60 Hz to 280 Hz',
    defaultVal: '120 Hz',
    taper: 'Logarithmic',
    smoothing: '25 ms SVF coefficient ramp',
    automationNotes: 'Recessed studio trim exposed to REAPER TCP/MCP inline UI; fixed 120 Hz matches classic bass clarity voicing.',
  },
  {
    id: 'stereo_mode',
    name: 'Output Routing',
    vst3Id: '0x0005',
    range: 'Stereo A/B (Inv) / Mono Sum',
    defaultVal: 'Stereo A/B (Inv)',
    taper: 'Discrete (2 states)',
    smoothing: '10 ms crossfade',
    automationNotes: 'Emulates dual-jack Output A (+Wet) and Output B (-Wet) hardware widening versus Output A (Mono) jack.',
  },
];

export const GUI_COMPONENT_SPECS: GuiComponentSpec[] = [
  {
    element: 'Die-Cast Stompbox Chassis',
    dimensions: '440 x 760 px (@1x logical, scalable 100%-200%)',
    material: 'Anodized metallic bronze-brown (#6E4E37 -> #4A3222) with micro-grain powder-coat noise and 3px chamfered aluminum rim.',
    interaction: 'Static grounded frame with directional 35-degree overhead studio key light and 18px ambient contact shadow.',
  },
  {
    element: 'Rotary Knobs (E. Level, Rate, Depth)',
    dimensions: '76 x 76 px diameter, 114 px horizontal pitch',
    material: '24-flute matte obsidian ribbed skirt, spun brushed-aluminum top cap with radial sheen, engraved white pointer notch.',
    interaction: '270-degree sweep (-135 deg to +135 deg). Vertical drag (200 px throw), Shift 10x fine mode, scroll wheel, double-click reset.',
  },
  {
    element: 'CHECK Indicator LED',
    dimensions: '18 x 18 px lens inside 28 px chamfered dark chrome bezel',
    material: 'Translucent crimson polycarbonate dome (#EF4444 active / #450A0A bypassed) with multi-stop optical radial bloom.',
    interaction: 'Reflects live JFET bypass engagement state and subtle LFO rail breathing modulation when active.',
  },
  {
    element: 'Hinged Rubber Foot Treadle',
    dimensions: '356 x 284 px pad with 36 px knurled silver thumbscrew',
    material: 'Vulcanized ribbed matte charcoal elastomer (#1B1E23) with debossed silkscreen nameplate and recessed border groove.',
    interaction: 'Spring-loaded visual depression (translateY +3 px, shadow collapse) on click or Spacebar; triggers clickless bypass + subtle relay thump.',
  },
  {
    element: 'Side 1/4-Inch TS Jack Nuts',
    dimensions: '20 x 54 px protruding machined steel collars (Left: Out A / Out B, Right: In)',
    material: 'Brushed nickel-plated hexagonal nuts and threaded sleeves aligned to silkscreen I/O legends.',
    interaction: 'Visual routing cues; Output B jack collar highlights when Stereo A/B widening is engaged.',
  },
];

export const REAPER_QA_ITEMS: ReaperQaItem[] = [
  {
    id: 'QA-01',
    category: 'Low-End Phase Integrity',
    verification: 'Sum Output A + Output B to mono on a 41.2 Hz E1 / 30.9 Hz B0 sine-plus-harmonics test signal.',
    target: '0.00 dB cancellation below 100 Hz; correlation > +0.98 in sub-bass band.',
  },
  {
    id: 'QA-02',
    category: 'Null Test (Dry Calibration)',
    verification: 'Set E. Level to 0.0% and invert phase against unprocessed REAPER track at 48 kHz and 96 kHz.',
    target: 'Residual difference < -118 dBFS (pure LR4 all-pass phase response preserved).',
  },
  {
    id: 'QA-03',
    category: 'REAPER Automation & Parameter Smoothing',
    verification: 'Write 16th-note square-wave automation envelopes on Rate, Depth, and E. Level via IParamValueQueue.',
    target: 'Zero zipper noise, zero clicks, sample-accurate parameter ramping across 32 to 2048 buffer sizes.',
  },
  {
    id: 'QA-04',
    category: 'Real-Time CPU & Memory Discipline',
    verification: 'Profile 24 stereo instances in REAPER 7.x at 48 kHz / 128 samples with Performance Meter & pluginval Level 10.',
    target: '< 0.55% single-core CPU per instance, 0 heap allocations in processBlock, 0 samples latency.',
  },
  {
    id: 'QA-05',
    category: 'HiDPI & Embedded UI Scaling',
    verification: 'Verify 100%, 150%, and 200% DPI scaling on Windows/macOS and REAPER TCP/MCP embedded FX controls.',
    target: 'Crisp vector/mipmap rendering with zero clipping; embedded knobs bidirectionally synced.',
  },
];

export const CPP_BLUEPRINT_CODE = `// LowTideCE2BProcessor.h — Lock-Free 64-Bit VST3 DSP Core (JUCE 8 / VST3 SDK)
#pragma once
#include <juce_audio_processors/juce_audio_processors.h>
#include <juce_dsp/juce_dsp.h>

class LowTideCE2BProcessor final : public juce::AudioProcessor {
public:
    void prepareToPlay (double sampleRate, int samplesPerBlock) override {
        juce::dsp::ProcessSpec monoSpec { sampleRate, static_cast<uint32_t>(samplesPerBlock), 1 };

        // 1. Phase-Coherent Linkwitz-Riley 4th-Order (24 dB/oct) Crossover
        crossover_.prepare (monoSpec);
        crossover_.setType (juce::dsp::LinkwitzRileyFilterType::allpass);
        crossover_.setCutoffFrequency (120.0f); // Sub-bass anchor locked to mono

        // 2. MN3007 1024-Stage Analog BBD Delay Line (Hermite Fractional Interpolation)
        bbdDelay_.prepare (monoSpec);
        bbdDelay_.setMaximumDelayInSamples (static_cast<int>(sampleRate * 0.030));

        // 3. Clock-Coupled Anti-Aliasing & Reconstruction Butterworth LPF (4th Order)
        reconstructFilter_.prepare (monoSpec);
        reconstructFilter_.setType (juce::dsp::StateVariableTPTFilterType::lowpass);
        reconstructFilter_.setCutoffFrequency (4200.0f);

        // 4. Parameter Smoothers (Zero Zipper Noise under REAPER Automation)
        rateSmoother_.reset (sampleRate, 0.018);
        depthSmoother_.reset (sampleRate, 0.015);
        levelSmoother_.reset (sampleRate, 0.012);
        bypassMix_.reset (sampleRate, 0.010);
    }

    void processBlock (juce::AudioBuffer<double>& buffer, juce::MidiBuffer&) override {
        juce::ScopedNoDenormals noDenormals;
        const int numSamples = buffer.getNumSamples();

        auto* left  = buffer.getWritePointer (0);
        auto* right = buffer.getNumChannels() > 1 ? buffer.getWritePointer (1) : nullptr;

        for (int n = 0; n < numSamples; ++n) {
            const double inMono = right ? 0.5 * (left[n] + right[n]) : left[n];

            // Split into phase-aligned Low (< fc) and High (> fc) bands
            double lowBand = 0.0, highBand = 0.0;
            crossover_.processSample (0, inMono, lowBand, highBand);

            // Analog Compander & JFET Asymmetric Warmth (High Band Only)
            const double driven = std::tanh ((highBand + 0.08 * highBand * highBand) * 1.42) * 0.78;

            // Boss Capacitor-Rounded Triangle LFO
            const double lfo = advanceRoundedTriangleLFO (rateSmoother_.getNextValue());
            const double delayMs = 6.8 + lfo * (0.35 + depthSmoother_.getNextValue() * 4.45);
            bbdDelay_.pushSample (0, driven);
            const double bbdRaw = bbdDelay_.popSample (0, delayMs * 0.001 * getSampleRate());

            // Clock-Coupled Warmth Reconstruction Filter
            const double wet = reconstructFilter_.processSample (0, bbdRaw);
            const double eLevel = levelSmoother_.getNextValue() * bypassMix_.getNextValue();

            // Classic Hardware Stereo Widening: Out A = Dry + Wet, Out B = Dry - Wet
            const double drySum = lowBand + highBand;
            left[n] = drySum + eLevel * wet;
            if (right != nullptr)
                right[n] = stereoMode_.load (std::memory_order_relaxed)
                    ? (drySum - eLevel * wet)
                    : (drySum + eLevel * wet);
        }
    }
};`;

export function generateMarkdownSpecification(): string {
  const paramRows = PARAMETER_SPECS.map(
    (p) => `| ${p.name} | \`${p.vst3Id}\` | ${p.range} | ${p.defaultVal} | ${p.taper} | ${p.smoothing} |`
  ).join('\n');

  const guiRows = GUI_COMPONENT_SPECS.map(
    (g) => `| **${g.element}** | ${g.dimensions} | ${g.material} | ${g.interaction} |`
  ).join('\n');

  const qaRows = REAPER_QA_ITEMS.map(
    (q) => `| \`${q.id}\` | ${q.category} | ${q.verification} | ${q.target} |`
  ).join('\n');

  return `# LowTide CE-2B — VST3 Bass Chorus Specification for REAPER

> **Document Type:** Senior Audio DSP & Photorealistic GUI Engineering Specification  
> **Target Format:** Steinberg VST3 (64-bit Double Precision \`kSample64\`, Windows / macOS / Linux)  
> **Primary Host:** Cockos REAPER 7.x  
> **Hardware Reference:** Classic Boss Bass Chorus (CE-2B / CEB-3 lineage, MN3007 Analog BBD)  

---

## 01. Executive Summary & Product Vision

**LowTide CE-2B** is a zero-latency VST3 bass chorus plugin engineered specifically for REAPER mix workflows. Modeled after the vintage Boss Bass Chorus compact pedal, it marries the lush, organic shimmer of an analog 1024-stage Bucket-Brigade Device (BBD) with strict sub-bass phase discipline.

Conventional full-band guitar choruses smear low-end pitch fundamentals (30 Hz–110 Hz), causing destructive phase cancellation and hollow kick-to-bass translation on club systems and mono playback. LowTide CE-2B solves this at the architectural core by isolating sub-bass energy via a phase-coherent 24 dB/oct Linkwitz-Riley crossover, locking the fundamental dead-center in mono while modulating only the upper harmonic register through an authentically modeled MN3007 analog delay path and classic inverted-phase stereo widening matrix.

### Core Design Pillars
1. **Uncompromised Sub-Bass Clarity:** 4th-order Linkwitz-Riley (LR4) crossover keeps frequencies below 120 Hz untouched, unmodulated, and 100% mono-coherent.
2. **Authentic Analog BBD Character:** Models variable-clock MN3007 delay line modulation, clock-coupled Butterworth anti-aliasing warmth, NE570 compander saturation, and capacitor-rounded triangle LFO motion.
3. **Hardware-Accurate Stereo Widening:** Replicates the iconic Boss dual-output topology (\`Output A: Dry + Wet\`, \`Output B: Dry - Wet\`), creating expansive stereo dimension that collapses cleanly to mono without hollowing out the bass fundamental.
4. **Tactile Photorealistic Stompbox Interface:** Faithfully renders the physical die-cast bronze stompbox with interactive rotary knobs (\`E. Level\`, \`Rate\`, \`Depth\`), recessed red \`CHECK\` LED, and spring-loaded hinged foot pedal switch.

---

## 02. DSP Signal Flow & Low-End Preservation Architecture

\`\`\`text
Input (Mono/Stereo)
  │
  ▼
[JFET Input Buffer & Headroom Trim]
  │
  ├─────────────────────────┐
  ▼ (Low Band < 120 Hz)     ▼ (High Band > 120 Hz)
[LR4 24 dB/oct Low-Pass]  [LR4 24 dB/oct High-Pass]
  │                         │
  │ (Locked Mono Sub)       ├──────────────────────────────────┐
  │                         ▼ (Dry High)                       ▼ (Wet BBD Path)
  │                    [Unity Dry Bus]          [NE570 Compander & Soft Warmth]
  │                         │                                  │
  │                         │                 [MN3007 1024-Stage BBD Delay Line]
  │                         │                     ▲  (6.8 ms ± 0.35..4.80 ms)
  │                         │                     │  [Rounded-Triangle LFO]
  │                         │                     │  (Rate: 0.15 - 6.00 Hz)
  │                         │                                  │
  │                         │               [4th-Order Clock-Coupled Reconstruction LPF]
  │                         │                       (3.7 kHz - 5.1 kHz dynamic)
  │                         │                                  │
  ▼                         ▼                                  ▼
[Hardware Stereo Widening Output Matrix (E. Level Control)]
  ├── Output A (Left / Mono): LowMono + HighDry + (E.Level × +HighWet)
  └── Output B (Right):       LowMono + HighDry + (E.Level × -HighWet)
\`\`\`

### Mathematical & Analog Modeling Details

- **Linkwitz-Riley 4th-Order Crossover (LR4):** Implemented by cascading two 2nd-order Butterworth Topology-Preserving Transform (TPT) state-variable filters ($Q = 1/\\sqrt{2}$) per band. At cutoff $f_c = 120\\text{ Hz}$, low-pass and high-pass outputs exhibit $-6\\text{ dB}$ magnitude and $0^\\circ$ relative phase shift, summing to a flat $0\\text{ dB}$ all-pass magnitude response.
- **BBD Delay & Variable Clock Law:** An MN3007 chip contains $N = 1024$ capacitive transfer stages. Delay time relates to clock frequency by $T_d = N / (2 f_{\\text{clk}})$. Sweeping $T_d$ between $2.0\\text{ ms}$ and $11.6\\text{ ms}$ shifts $f_{\\text{clk}}$ from $256\\text{ kHz}$ down to $44.1\\text{ kHz}$. As delay lengthens, the reconstruction low-pass filter tracks downward ($3.7\\text{ kHz}$–$5.1\\text{ kHz}$), recreating the darker, creamier tone on deep sweeps.
- **Fractional Delay Interpolation:** 4-point 3rd-order Hermite polynomial interpolation eliminates pitch-sweep aliasing artifacts while keeping CPU cost minimal.
- **Capacitor-Rounded LFO:** Classic Boss CE pedals integrate a square wave through an op-amp RC network, producing a triangle wave with gently rounded peaks. Modeled via a soft-clipped cubic shaping function on a phase accumulator, eliminating abrupt pitch-reversal "kinks" at high depth settings.
- **Compander & JFET Saturation:** Mild asymmetric waveshaping $y = \\tanh(1.42(x + 0.08x^2))$ introduces subtle 2nd- and 3rd-order harmonic glue prior to the delay line without muddying the clean fundamental.
- **Mono-Safe Stereo Widening:** Inverting wet polarity on \`Output B\` creates spacious decorrelation across the upper bass spectrum. When REAPER's master bus is summed to mono, \`+Wet\` and \`-Wet\` cancel cleanly while \`LowMono + HighDry\` remains untouched at full punch.

---

## 03. Parameter Map & REAPER VST3 Integration

| Parameter | VST3 ID | Display Range | Default | Taper Curve | Smoothing |
| :--- | :--- | :--- | :--- | :--- | :--- |
${paramRows}

### REAPER 7.x Host Integration Requirements
- **64-Bit Double Precision (\`kSample64\`):** Native \`processBlock<double>\` implementation matching REAPER's 64-bit internal mixing engine without truncation.
- **Sample-Accurate Automation:** Consume Steinberg \`IParamValueQueue\` automation points per audio buffer and feed exponential smoothers so abrupt envelope lanes never click.
- **Zero Latency Reporting:** Report \`0\` samples latency (\`getLatencySamples() == 0\`) for frictionless live bass tracking through REAPER input monitoring.
- **Bidirectional Bypass Flag:** Register the stompbox footswitch parameter with \`kIsBypass\` so clicking REAPER's FX window bypass checkbox physically toggles the pedal's red \`CHECK\` LED and footswitch state.
- **Embedded TCP / MCP Controls:** Expose \`E. Level\`, \`Rate\`, \`Depth\`, and \`Low Crossover\` cleanly for REAPER's embedded Track Control Panel and Mixer Control Panel mini-knobs.
- **State Persistence:** Versioned XML/JSON chunk via \`getStateInformation\` / \`setStateInformation\` supporting REAPER's native preset library (\`.RPL\`) and Undo history.

---

## 04. Photorealistic Stompbox GUI Design Specification

The plugin window replicates the physical geometry, tactile materials, and studio lighting of a classic vintage Boss Bass Chorus compact pedal at a vertical stompbox aspect ratio (\`440 × 760 px\` logical base, crisp HiDPI vector/oversampled scaling from \`100%\` to \`200%\`).

### Lighting & Material Model
- **Key Light:** Overhead directional studio softbox at $35^\\circ$ elevation from upper-left, casting crisp bevel highlights along the sloped knob deck and subtle grounded contact shadows beneath the three rotary knobs and hinged treadle.
- **Chassis Palette:** Anodized metallic bronze-brown enclosure (\`#78563D\` highlight, \`#5B3F2B\` mid-body, \`#382518\` recessed shadow) accented with high-contrast warm off-white silkscreen lettering (\`#F5EFE6\`) and brushed nickel hardware.

### Physical Control Specifications

| Component | Dimensions (@1x) | Surface Material & Finish | Interaction & Feedback |
| :--- | :--- | :--- | :--- |
${guiRows}

---

## 05. Interaction Ergonomics & Accessibility

- **Rotary Knob Manipulation:** Vertical mouse drag (\`200 px\` = full \`0%–100%\` throw) matching standard DAW plugin muscle memory. Holding \`Shift\` (or \`Ctrl/Cmd\`) engages \`10x\` fine precision scaling.
- **Instant Precision Feedback:** Hovering or dragging any knob reveals a crisp tabular-monospace readout overlay (e.g., \`0.92 Hz\`, \`58%\`, \`-4.2 dB\`) without cluttering the authentic pedal faceplate at rest.
- **Quick Reset & Wheel:** Double-clicking any knob returns it to its calibrated analog sweet spot; mouse scroll wheel steps in \`2%\` increments (\`0.2%\` with \`Shift\`).
- **Keyboard & Screen Reader Support:** Full focus ring navigation (\`Tab\`), \`ArrowUp/Down\` stepping, \`Home/End\` min/max jumps, \`Space/Enter\` stompbox footswitch toggle, and explicit ARIA / VST3 parameter value announcements.

---

## 06. C++20 / JUCE 8 Implementation Blueprint & QA Plan

### Real-Time Audio-Thread Invariants
- Zero heap allocations (\`malloc\`, \`new\`, \`std::vector::push_back\`), zero mutex locks, and zero system calls inside \`processBlock\`.
- Denormal floating-point protection via \`juce::ScopedNoDenormals\` to prevent CPU spikes during quiet bass tails.
- Lock-free \`std::atomic<float>\` parameter transport between UI message thread and DSP audio thread.

\`\`\`cpp
${CPP_BLUEPRINT_CODE}
\`\`\`

### REAPER Verification & QA Matrix

| Test ID | Category | Verification Procedure | Acceptance Target |
| :--- | :--- | :--- | :--- |
${qaRows}

---

[^1]: created by hgtech.info
`;
}
