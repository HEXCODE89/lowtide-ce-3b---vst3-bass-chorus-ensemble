import React, { useState } from 'react';
import { Check, Copy, FileText } from 'lucide-react';
import {
  CPP_BLUEPRINT_CODE,
  GUI_COMPONENT_SPECS,
  PARAMETER_SPECS,
  REAPER_QA_ITEMS,
  generateMarkdownSpecification,
} from '../data/specDocument';
import { SignalFlowDiagram } from './SignalFlowDiagram';

interface SpecDocumentViewProps {
  onCopyMarkdown: () => void;
  onDownloadMarkdown: () => void;
  copiedMarkdown: boolean;
}

export const SpecDocumentView: React.FC<SpecDocumentViewProps> = ({
  onCopyMarkdown,
  onDownloadMarkdown,
  copiedMarkdown,
}) => {
  const [copiedCpp, setCopiedCpp] = useState(false);
  const [showRawMarkdown, setShowRawMarkdown] = useState(false);
  const [pcbImgFailed, setPcbImgFailed] = useState(false);
  const [pedalImgFailed, setPedalImgFailed] = useState(false);

  const handleCopyCpp = async () => {
    try {
      await navigator.clipboard.writeText(CPP_BLUEPRINT_CODE);
      setCopiedCpp(true);
      window.setTimeout(() => setCopiedCpp(false), 1800);
    } catch {
      setCopiedCpp(false);
    }
  };

  const rawMarkdown = generateMarkdownSpecification();

  return (
    <article className="space-y-16">
      {/* Note Mode Switcher Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800/90">
        <div>
          <h2 className="text-xl font-bold text-slate-100">
            Structured Engineering &amp; GUI Specification
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Formatted for direct import into Obsidian, Notion, Apple Notes, or plain Markdown archives.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-0.5 bg-[#11151E] border border-slate-800 rounded-md">
            <button
              type="button"
              onClick={() => setShowRawMarkdown(false)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !showRawMarkdown
                  ? 'bg-slate-800 text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Formatted Spec
            </button>
            <button
              type="button"
              onClick={() => setShowRawMarkdown(true)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showRawMarkdown
                  ? 'bg-slate-800 text-amber-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Raw Markdown Note
            </button>
          </div>

          <button
            type="button"
            onClick={onCopyMarkdown}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#141923] border border-slate-700/80 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedMarkdown ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copied Note</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-400" />
                <span>Copy Markdown</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDownloadMarkdown}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Save .md Note</span>
          </button>
        </div>
      </div>

      {showRawMarkdown ? (
        <section aria-label="Raw Markdown Note Preview" className="bg-[#0F131C] border border-slate-800 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800/80">
            <span className="text-xs font-mono text-slate-400">
              LowTide_CE2B_VST3_Bass_Chorus_Spec.md
            </span>
            <span className="text-xs font-mono text-amber-300">
              Ready for personal notes
            </span>
          </div>
          <pre className="text-xs sm:text-sm font-mono text-slate-300 whitespace-pre-wrap leading-relaxed overflow-x-auto max-h-[720px] overflow-y-auto">
            {rawMarkdown}
          </pre>
        </section>
      ) : (
        <>
          {/* 01. Executive Summary & Product Vision */}
          <section id="overview" className="scroll-mt-24 space-y-6">
            <div className="space-y-2">
              <div className="text-xs font-mono text-amber-400">Section 01</div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-100 tracking-tight">
                01. Executive Summary &amp; Product Vision
              </h2>
            </div>

            <div className="grid lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 space-y-4 text-base text-slate-300 leading-relaxed max-w-[68ch]">
                <p>
                  <strong className="text-slate-100 font-semibold">LowTide CE-2B</strong> is a zero-latency,
                  64-bit VST3 bass chorus plugin architected specifically for Cockos REAPER 7.x production
                  environments. Modeled after the vintage Boss Bass Chorus compact pedal, it recreates the warm
                  analog shimmer of a 1024-stage Bucket-Brigade Device (BBD) while enforcing strict low-end phase
                  preservation for modern mixing.
                </p>
                <p>
                  Traditional full-range guitar chorus pedals detune sub-bass fundamentals between 30 Hz and
                  110 Hz, creating hollow pitch beating and destructive phase cancellation when summed to mono.
                  LowTide CE-2B eliminates this compromise by splitting the incoming bass track through a
                  phase-coherent 24 dB/oct Linkwitz-Riley (LR4) crossover—anchoring sub-bass energy untouched at
                  dead-center mono while routing only upper harmonic content into the modulated MN3007 analog
                  delay engine and classic inverted-phase stereo widening matrix.
                </p>
              </div>

              <div className="lg:col-span-5 grid sm:grid-cols-2 gap-4">
                <div className="bg-[#11151E] border border-slate-800/90 rounded-lg p-4">
                  <div className="text-xs font-mono text-slate-400">Plugin Format</div>
                  <div className="text-lg font-mono font-semibold text-slate-100 mt-1 tabular-nums">
                    VST3 · 64-bit
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Native kSample64 for REAPER
                  </div>
                </div>

                <div className="bg-[#11151E] border border-slate-800/90 rounded-lg p-4">
                  <div className="text-xs font-mono text-slate-400">Reported Latency</div>
                  <div className="text-lg font-mono font-semibold text-slate-100 mt-1 tabular-nums">
                    0 samples
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Zero-latency live tracking
                  </div>
                </div>

                <div className="bg-[#11151E] border border-slate-800/90 rounded-lg p-4">
                  <div className="text-xs font-mono text-slate-400">Crossover Topology</div>
                  <div className="text-lg font-mono font-semibold text-amber-300 mt-1 tabular-nums">
                    LR4 · 24 dB/oct
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    120 Hz default mono anchor
                  </div>
                </div>

                <div className="bg-[#11151E] border border-slate-800/90 rounded-lg p-4">
                  <div className="text-xs font-mono text-slate-400">CPU Target Budget</div>
                  <div className="text-lg font-mono font-semibold text-slate-100 mt-1 tabular-nums">
                    &lt; 0.55 %
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    48 kHz / 128 samples single core
                  </div>
                </div>
              </div>
            </div>
          </section>

          <hr className="border-slate-800/80" />

          {/* 02. DSP Signal Flow & Low-End Architecture */}
          <section id="dsp" className="scroll-mt-24 space-y-8">
            <div className="space-y-2">
              <div className="text-xs font-mono text-amber-400">Section 02</div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-100 tracking-tight">
                02. DSP Signal Flow &amp; Low-End Preservation Architecture
              </h2>
            </div>

            <SignalFlowDiagram />

            <div className="grid lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-6 space-y-5 text-sm text-slate-300 leading-relaxed">
                <div>
                  <h3 className="text-base font-semibold text-slate-100 mb-1.5">
                    Phase-Coherent LR4 Sub-Bass Isolation
                  </h3>
                  <p>
                    Two cascaded 2nd-order Butterworth Topology-Preserving Transform (TPT) state-variable
                    filters (<span className="font-mono text-amber-300">Q = 0.7071</span>) divide the signal at{' '}
                    <span className="font-mono text-amber-300">f_c = 120 Hz</span>. Both outputs exhibit{' '}
                    <span className="font-mono">-6 dB</span> gain and exact{' '}
                    <span className="font-mono">0°</span> relative phase difference at crossover, ensuring flat{' '}
                    <span className="font-mono">0 dB</span> magnitude summation with zero notch artifacts when
                    recombined.
                  </p>
                </div>

                <div>
                  <h3 className="text-base font-semibold text-slate-100 mb-1.5">
                    MN3007 Bucket-Brigade Device &amp; Clock-Coupled Warmth
                  </h3>
                  <p>
                    An MN3007 analog BBD shifts charge across <span className="font-mono">N = 1024</span>{' '}
                    capacitive buckets at variable clock frequency{' '}
                    <span className="font-mono text-sky-300">f_clk = N / (2 · T_d)</span>. Modulating delay
                    time from <span className="font-mono">2.0 ms</span> to{' '}
                    <span className="font-mono">11.6 ms</span> shifts clock rate dynamically from 256 kHz down
                    to 44.1 kHz. Coupling the 4th-order Butterworth reconstruction LPF cutoff (
                    <span className="font-mono">3.7 kHz – 5.1 kHz</span>) to delay excursion naturally darkens
                    deeper sweeps while 4-point Hermite interpolation prevents pitch-sweep aliasing.
                  </p>
                </div>

                <div>
                  <h3 className="text-base font-semibold text-slate-100 mb-1.5">
                    Compander Warmth &amp; Inverted-Phase Stereo Widening
                  </h3>
                  <p>
                    Before the BBD delay line, soft asymmetric waveshaping{' '}
                    <span className="font-mono text-amber-300">y = tanh(1.42 · (x + 0.08x²))</span> captures
                    NE570 compander glue and subtle 2nd-order warmth. At the output stage, inverting the wet
                    signal on Output B (<span className="font-mono">Out A = Dry + Wet</span>,{' '}
                    <span className="font-mono">Out B = Dry − Wet</span>) generates dramatic studio width that
                    collapses cleanly to mono without hollowing the dry fundamental.
                  </p>
                </div>
              </div>

              <figure className="lg:col-span-6 flex flex-col bg-[#11151E] border border-slate-800/90 rounded-lg overflow-hidden">
                <div className="relative flex-1 min-h-[240px] bg-[#0D1017]">
                  {!pcbImgFailed ? (
                    <img
                      src="/src/assets/images/bbd_circuit_reference_1795939918567.jpg"
                      alt="Macro laboratory reference of a vintage Japanese MN3005/MN3007 Bucket-Brigade Device analog delay circuit board with WIMA film capacitors"
                      referrerPolicy="no-referrer"
                      onError={() => setPcbImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#121620]">
                      <div className="text-sm font-mono text-amber-300">MN3007 Analog BBD Reference</div>
                      <div className="text-xs text-slate-400 mt-1">
                        1024-stage Bucket-Brigade Device · WIMA film anti-aliasing stage
                      </div>
                    </div>
                  )}
                </div>
                <figcaption className="p-4 border-t border-slate-800/80 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2">
                  <span>Hardware PCB Reference: Vintage Japanese MN-Series BBD IC &amp; Film Anti-Aliasing Network</span>
                  <span className="font-mono text-slate-500">Fig. 2.1</span>
                </figcaption>
              </figure>
            </div>
          </section>

          <hr className="border-slate-800/80" />

          {/* 03. Parameter Map & REAPER VST3 Integration */}
          <section id="parameters" className="scroll-mt-24 space-y-6">
            <div className="space-y-2">
              <div className="text-xs font-mono text-amber-400">Section 03</div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-100 tracking-tight">
                03. Parameter Matrix &amp; REAPER VST3 Host Integration
              </h2>
            </div>

            <div className="bg-[#11151E] border border-slate-800/90 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 bg-[#0E121A] text-xs font-mono text-slate-400">
                      <th className="py-3 px-4 font-medium">Parameter</th>
                      <th className="py-3 px-4 font-medium">VST3 ID</th>
                      <th className="py-3 px-4 font-medium">Display Range</th>
                      <th className="py-3 px-4 font-medium">Default</th>
                      <th className="py-3 px-4 font-medium">Taper &amp; Smoothing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-sm">
                    {PARAMETER_SPECS.map((param) => (
                      <tr key={param.id} className="hover:bg-slate-900/40 transition-colors">
                        <td className="py-3.5 px-4 align-top">
                          <div className="font-semibold text-slate-100 whitespace-nowrap">{param.name}</div>
                          <div className="text-xs text-slate-400 mt-1 max-w-xs leading-snug">
                            {param.automationNotes}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-top font-mono text-xs text-amber-300 tabular-nums whitespace-nowrap">
                          {param.vst3Id}
                        </td>
                        <td className="py-3.5 px-4 align-top font-mono text-xs text-slate-200 tabular-nums whitespace-nowrap">
                          {param.range}
                        </td>
                        <td className="py-3.5 px-4 align-top font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                          {param.defaultVal}
                        </td>
                        <td className="py-3.5 px-4 align-top text-xs text-slate-300">
                          <div>{param.taper}</div>
                          <div className="font-mono text-slate-400 mt-0.5 tabular-nums">{param.smoothing}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-5">
              <div className="bg-[#11151E] border border-slate-800/90 rounded-lg p-5">
                <h3 className="text-sm font-semibold text-slate-100">Sample-Accurate REAPER Envelopes</h3>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  Consumes Steinberg <span className="font-mono text-slate-300">IParamValueQueue</span> offsets
                  per block and drives exponential smoothers (12–25 ms), eliminating zipper artifacts even on
                  instantaneous square-wave automation lanes.
                </p>
              </div>
              <div className="bg-[#11151E] border border-slate-800/90 rounded-lg p-5">
                <h3 className="text-sm font-semibold text-slate-100">Bidirectional Bypass &amp; TCP Embed</h3>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  Registers the footswitch with <span className="font-mono text-slate-300">kIsBypass</span> so
                  REAPER&apos;s FX bypass checkbox physically toggles the red CHECK LED. Exposes core knobs for
                  inline Track/Mixer Control Panel control.
                </p>
              </div>
              <div className="bg-[#11151E] border border-slate-800/90 rounded-lg p-5">
                <h3 className="text-sm font-semibold text-slate-100">Double-Precision &amp; RPL Presets</h3>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  Processes natively in 64-bit IEEE-754 floating point (<span className="font-mono text-slate-300">kSample64</span>)
                  to match REAPER&apos;s mixing engine, with versioned state chunks compatible with native{' '}
                  <span className="font-mono text-slate-300">.RPL</span> preset banks.
                </p>
              </div>
            </div>
          </section>

          <hr className="border-slate-800/80" />

          {/* 04. Photorealistic Stompbox GUI Specification */}
          <section id="gui" className="scroll-mt-24 space-y-8">
            <div className="space-y-2">
              <div className="text-xs font-mono text-amber-400">Section 04</div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-100 tracking-tight">
                04. Photorealistic Stompbox GUI Design Specification
              </h2>
            </div>

            <div className="grid lg:grid-cols-12 gap-8 items-stretch">
              <figure className="lg:col-span-5 flex flex-col bg-[#11151E] border border-slate-800/90 rounded-lg overflow-hidden">
                <div className="relative flex-1 min-h-[260px] bg-[#0D1017]">
                  {!pedalImgFailed ? (
                    <img
                      src="/src/assets/images/stompbox_lighting_study_1795939919244.jpg"
                      alt="Studio lighting and material reference of a vintage metallic bronze-brown bass chorus compact stompbox chassis"
                      referrerPolicy="no-referrer"
                      onError={() => setPedalImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#121620]">
                      <div className="text-sm font-mono text-amber-300">Chassis Material &amp; Lighting Study</div>
                      <div className="text-xs text-slate-400 mt-1">
                        35-degree directional softbox · Anodized metallic bronze die-cast finish
                      </div>
                    </div>
                  )}
                </div>
                <figcaption className="p-4 border-t border-slate-800/80 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2">
                  <span>Surface Material &amp; 35° Directional Lighting Study (Anodized Bronze Die-Cast)</span>
                  <span className="font-mono text-slate-500">Fig. 4.1</span>
                </figcaption>
              </figure>

              <div className="lg:col-span-7 bg-[#11151E] border border-slate-800/90 rounded-lg overflow-hidden">
                <div className="divide-y divide-slate-800/75">
                  {GUI_COMPONENT_SPECS.map((item) => (
                    <div key={item.element} className="p-4 space-y-1.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-100">{item.element}</h3>
                        <span className="text-xs font-mono text-amber-300 tabular-nums">{item.dimensions}</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{item.material}</p>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        <span className="text-slate-300 font-medium">Interaction: </span>
                        {item.interaction}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 05. Interaction Ergonomics & Accessibility */}
            <div className="grid md:grid-cols-2 gap-6 pt-2">
              <div className="bg-[#11151E] border border-slate-800/90 rounded-lg p-5 space-y-3">
                <h3 className="text-base font-semibold text-slate-100">
                  05. Tactile Ergonomics &amp; Micro-Interaction Budget
                </h3>
                <ul className="space-y-2 text-sm text-slate-300 leading-relaxed">
                  <li>
                    <strong className="text-slate-100">Vertical Drag Standard:</strong> 200 px drag covers
                    full 270° sweep; holding <span className="font-mono text-amber-300">Shift</span> engages
                    10x fine calibration (1200 px throw).
                  </li>
                  <li>
                    <strong className="text-slate-100">On-Demand Numeric Precision:</strong> Faceplate stays
                    authentic at rest; hovering or turning any knob raises a crisp tabular-monospace HUD readout.
                  </li>
                  <li>
                    <strong className="text-slate-100">Mechanical Footswitch Tactility:</strong> Clicking the
                    rubber treadle visibly depresses the plate by 3 px, tightens cast shadows within 100 ms, and
                    triggers clickless 10 ms JFET crossfading.
                  </li>
                </ul>
              </div>

              <div className="bg-[#11151E] border border-slate-800/90 rounded-lg p-5 space-y-3">
                <h3 className="text-base font-semibold text-slate-100">
                  HiDPI Scaling &amp; Accessibility Compliance
                </h3>
                <ul className="space-y-2 text-sm text-slate-300 leading-relaxed">
                  <li>
                    <strong className="text-slate-100">Vector + 3x Oversampled Assets:</strong> Supports REAPER
                    100%, 125%, 150%, and 200% UI scaling with razor-sharp silkscreen typography on Retina/4K
                    displays.
                  </li>
                  <li>
                    <strong className="text-slate-100">Non-Hue-Only Bypass Signaling:</strong> Red CHECK LED is
                    paired with explicit silkscreen state text and ARIA pressed attributes for color-blind clarity.
                  </li>
                  <li>
                    <strong className="text-slate-100">Full Keyboard Operation:</strong> Focusable sliders (
                    <span className="font-mono">ArrowUp/Down</span>, <span className="font-mono">Home/End</span>,{' '}
                    <span className="font-mono">R</span> reset) and <span className="font-mono">Space/Enter</span>{' '}
                    footswitch control.
                  </li>
                </ul>
              </div>
            </div>
          </section>

          <hr className="border-slate-800/80" />

          {/* 06. C++20 / JUCE 8 Implementation Blueprint & QA Plan */}
          <section id="blueprint" className="scroll-mt-24 space-y-8">
            <div className="space-y-2">
              <div className="text-xs font-mono text-amber-400">Section 06</div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-100 tracking-tight">
                06. C++20 / JUCE 8 Implementation Blueprint &amp; REAPER QA Plan
              </h2>
            </div>

            <div className="bg-[#0D1017] border border-slate-800 rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-[#11151E]">
                <span className="text-xs font-mono text-slate-300">
                  Source/DSP/LowTideCE2BProcessor.h · Lock-Free Double-Precision Audio Thread
                </span>
                <button
                  type="button"
                  onClick={handleCopyCpp}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700/80 rounded transition-colors cursor-pointer"
                >
                  {copiedCpp ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied C++</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Snippet</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-5 text-xs sm:text-[13px] font-mono text-slate-200 overflow-x-auto leading-relaxed">
                <code>{CPP_BLUEPRINT_CODE}</code>
              </pre>
            </div>

            <div className="bg-[#11151E] border border-slate-800/90 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 bg-[#0E121A]">
                <h3 className="text-sm font-semibold text-slate-100">
                  REAPER 7.x Verification &amp; Release Acceptance Matrix
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-xs font-mono text-slate-400">
                      <th className="py-3 px-4 font-medium">ID</th>
                      <th className="py-3 px-4 font-medium">Verification Area</th>
                      <th className="py-3 px-4 font-medium">Test Procedure</th>
                      <th className="py-3 px-4 font-medium">Acceptance Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-sm">
                    {REAPER_QA_ITEMS.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-900/40 transition-colors">
                        <td className="py-3 px-4 font-mono text-xs text-amber-300 tabular-nums whitespace-nowrap align-top">
                          {item.id}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-100 whitespace-nowrap align-top">
                          {item.category}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-300 leading-relaxed align-top">
                          {item.verification}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-emerald-300/90 leading-relaxed align-top">
                          {item.target}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </>
      )}

      {/* Document Footnote */}
      <footer className="pt-8 border-t border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-400">
        <div className="font-mono">
          <sup className="text-amber-400 mr-1">1</sup>
          Footnote: created by{' '}
          <a
            href="https://hgtech.info"
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-200 underline decoration-slate-600 underline-offset-4 hover:text-amber-300 transition-colors"
          >
            hgtech.info
          </a>
        </div>
        <div className="text-slate-500">
          LowTide CE-2B · VST3 Bass Chorus Technical Specification for REAPER
        </div>
      </footer>
    </article>
  );
};
