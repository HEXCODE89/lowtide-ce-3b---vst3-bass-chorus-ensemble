import React, { useState } from 'react';

interface BlockInfo {
  id: string;
  title: string;
  spec: string;
  detail: string;
}

const DSP_BLOCKS: Record<string, BlockInfo> = {
  input: {
    id: 'input',
    title: 'JFET Input Buffer & Unity Trim',
    spec: '64-bit Float · High-Z Voicing',
    detail:
      'Preserves instrument transient headroom at 0 samples latency. Sums stereo host tracks cleanly into the BBD mono-input stage while passing full dry dynamics with zero digital clipping.',
  },
  crossover: {
    id: 'crossover',
    title: 'Linkwitz-Riley 4th-Order (LR4) Crossover',
    spec: '24 dB/oct · f_c = 120 Hz · 0 deg Relative Phase',
    detail:
      'Two cascaded 2nd-order Butterworth TPT State-Variable Filters (Q = 0.7071) split the bass signal into Low (< 120 Hz) and High (> 120 Hz) bands. Summing both bands yields a completely flat 0 dB all-pass response with rock-solid sub-bass focus.',
  },
  subpath: {
    id: 'subpath',
    title: 'Locked Mono Sub-Bass Path',
    spec: '20 Hz - 120 Hz · Unmodulated Unity Anchor',
    detail:
      'Completely bypasses pitch modulation and stereo phase inversion. Fundamentals on 4-string (E1 41.2 Hz) and 5-string (B0 30.9 Hz) bass guitars stay phase-locked at dead center for maximum mix punch and club/mono translation.',
  },
  bbd: {
    id: 'bbd',
    title: 'MN3007 1024-Stage Analog BBD Emulation',
    spec: '6.8 ms Center · ±0.35 to ±4.80 ms · Hermite Interp',
    detail:
      'Models NE570 compander soft saturation (tanh asymmetric curve), a 1024-stage variable-clock delay line using 4-point Hermite interpolation, and a dynamic clock-coupled 4th-order Butterworth reconstruction LPF (3.7 kHz - 5.1 kHz) for signature warm analog shimmer.',
  },
  lfo: {
    id: 'lfo',
    title: 'Capacitor-Rounded Triangle LFO',
    spec: '0.15 Hz - 6.00 Hz · Exponential Pot Taper',
    detail:
      'Replicates the Boss op-amp RC integrator waveform: linear pitch glides through zero-crossings with softly rounded turnarounds at the peaks, eliminating unnatural chirping during wide Depth sweeps.',
  },
  matrix: {
    id: 'matrix',
    title: 'Classic Hardware Stereo Widening Matrix',
    spec: 'Out A = Dry + E.Level(+Wet) · Out B = Dry + E.Level(-Wet)',
    detail:
      'Exact dual-jack Boss CE-series output topology. Inverting wet polarity on Output B generates lush stereo width across upper harmonics while guaranteeing that mono fold-down cleanly cancels the wet phase delta without thinning the dry bass.',
  },
};

export const SignalFlowDiagram: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>('crossover');
  const activeBlock = DSP_BLOCKS[selectedId] ?? DSP_BLOCKS.crossover;

  const boxClass = (id: string) =>
    `cursor-pointer transition-opacity ${selectedId === id ? 'opacity-100' : 'opacity-85 hover:opacity-100'}`;

  return (
    <div className="bg-[#11151E] border border-slate-800/90 rounded-lg p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <h3 className="text-base font-semibold text-slate-100">
          Interactive DSP Signal-Flow Schematic
        </h3>
        <span className="text-xs font-mono text-slate-400">
          Select any processing stage to inspect equations and tolerances
        </span>
      </div>

      <div className="overflow-x-auto pb-2">
        <svg
          viewBox="0 0 880 276"
          className="w-full min-w-[680px] h-auto"
          role="img"
          aria-label="LowTide CE-2B Bass Chorus DSP Signal Flow Block Diagram"
        >
          <defs>
            <marker id="arrowAmber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#F59E0B" />
            </marker>
            <marker id="arrowSky" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#38BDF8" />
            </marker>
            <marker id="arrowSlate" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#94A3B8" />
            </marker>
          </defs>

          {/* Connecting Signal Paths */}
          {/* Input -> Crossover */}
          <line x1="138" y1="112" x2="180" y2="112" stroke="#94A3B8" strokeWidth="2" markerEnd="url(#arrowSlate)" />

          {/* Crossover -> Low Mono Path */}
          <path d="M 262 82 L 262 46 L 352 46" fill="none" stroke="#F59E0B" strokeWidth="2.2" markerEnd="url(#arrowAmber)" />
          <path d="M 556 46 L 680 46 L 680 86" fill="none" stroke="#F59E0B" strokeWidth="2.2" markerEnd="url(#arrowAmber)" />

          {/* Crossover -> High Dry & High Wet Split */}
          <path d="M 332 112 L 368 112" fill="none" stroke="#38BDF8" strokeWidth="2" />
          {/* Dry High Bypass Wire */}
          <path d="M 368 112 L 368 100 L 628 100 L 628 112" fill="none" stroke="#94A3B8" strokeWidth="1.6" strokeDasharray="5 4" markerEnd="url(#arrowSlate)" />
          <text x="498" y="92" textAnchor="middle" fill="#94A3B8" fontSize="10" className="font-mono">
            High-Band Dry Path (Unity)
          </text>

          {/* High -> BBD Wet */}
          <path d="M 368 112 L 368 162 L 404 162" fill="none" stroke="#38BDF8" strokeWidth="2.2" markerEnd="url(#arrowSky)" />

          {/* BBD Wet -> Stereo Matrix */}
          <path d="M 604 162 L 680 162 L 680 144" fill="none" stroke="#38BDF8" strokeWidth="2.2" markerEnd="url(#arrowSky)" />

          {/* LFO -> BBD */}
          <line x1="504" y1="216" x2="504" y2="196" stroke="#38BDF8" strokeWidth="1.8" strokeDasharray="3 3" markerEnd="url(#arrowSky)" />

          {/* Stereo Matrix -> Out A & Out B */}
          <line x1="794" y1="98" x2="846" y2="98" stroke="#F59E0B" strokeWidth="2" markerEnd="url(#arrowAmber)" />
          <line x1="794" y1="134" x2="846" y2="134" stroke="#38BDF8" strokeWidth="2" markerEnd="url(#arrowSky)" />

          {/* Output Labels */}
          <text x="854" y="94" fill="#FDE68A" fontSize="10" fontWeight="600" className="font-mono">OUT A</text>
          <text x="854" y="106" fill="#94A3B8" fontSize="9" className="font-mono">L (+W)</text>
          <text x="854" y="130" fill="#7DD3FC" fontSize="10" fontWeight="600" className="font-mono">OUT B</text>
          <text x="854" y="142" fill="#94A3B8" fontSize="9" className="font-mono">R (-W)</text>

          {/* Block 1: Input Buffer */}
          <g className={boxClass('input')} onClick={() => setSelectedId('input')}>
            <rect
              x="16"
              y="84"
              width="122"
              height="56"
              rx="6"
              fill={selectedId === 'input' ? '#1E2534' : '#151A25'}
              stroke={selectedId === 'input' ? '#F59E0B' : '#334155'}
              strokeWidth={selectedId === 'input' ? '2' : '1.2'}
            />
            <text x="77" y="108" textAnchor="middle" fill="#F1F5F9" fontSize="11.5" fontWeight="600">Input Buffer</text>
            <text x="77" y="125" textAnchor="middle" fill="#94A3B8" fontSize="9.5" className="font-mono">JFET · 64-bit</text>
          </g>

          {/* Block 2: LR4 Crossover */}
          <g className={boxClass('crossover')} onClick={() => setSelectedId('crossover')}>
            <rect
              x="184"
              y="84"
              width="148"
              height="56"
              rx="6"
              fill={selectedId === 'crossover' ? '#241E16' : '#151A25'}
              stroke={selectedId === 'crossover' ? '#F59E0B' : '#475569'}
              strokeWidth={selectedId === 'crossover' ? '2' : '1.2'}
            />
            <text x="258" y="108" textAnchor="middle" fill="#FEF3C7" fontSize="11.5" fontWeight="600">LR4 Crossover</text>
            <text x="258" y="125" textAnchor="middle" fill="#F59E0B" fontSize="9.5" className="font-mono">24 dB/oct · 120 Hz</text>
          </g>

          {/* Block 3: Locked Mono Sub Path */}
          <g className={boxClass('subpath')} onClick={() => setSelectedId('subpath')}>
            <rect
              x="356"
              y="20"
              width="200"
              height="52"
              rx="6"
              fill={selectedId === 'subpath' ? '#241E16' : '#151A25'}
              stroke={selectedId === 'subpath' ? '#F59E0B' : '#78350F'}
              strokeWidth={selectedId === 'subpath' ? '2' : '1.2'}
            />
            <text x="456" y="42" textAnchor="middle" fill="#FDE68A" fontSize="11.5" fontWeight="600">Mono Sub-Bass Anchor</text>
            <text x="456" y="59" textAnchor="middle" fill="#D97706" fontSize="9.5" className="font-mono">&lt; 120 Hz · Unmodulated</text>
          </g>

          {/* Block 4: MN3007 Analog BBD */}
          <g className={boxClass('bbd')} onClick={() => setSelectedId('bbd')}>
            <rect
              x="408"
              y="130"
              width="196"
              height="64"
              rx="6"
              fill={selectedId === 'bbd' ? '#132233' : '#151A25'}
              stroke={selectedId === 'bbd' ? '#38BDF8' : '#334155'}
              strokeWidth={selectedId === 'bbd' ? '2' : '1.2'}
            />
            <text x="506" y="154" textAnchor="middle" fill="#E0F2FE" fontSize="11.5" fontWeight="600">MN3007 BBD Engine</text>
            <text x="506" y="170" textAnchor="middle" fill="#7DD3FC" fontSize="9.5" className="font-mono">Compander + 1024-Stage</text>
            <text x="506" y="184" textAnchor="middle" fill="#94A3B8" fontSize="9" className="font-mono">Clock-Coupled 4th-Ord LPF</text>
          </g>

          {/* Block 5: Rounded Triangle LFO */}
          <g className={boxClass('lfo')} onClick={() => setSelectedId('lfo')}>
            <rect
              x="420"
              y="218"
              width="172"
              height="44"
              rx="6"
              fill={selectedId === 'lfo' ? '#132233' : '#151A25'}
              stroke={selectedId === 'lfo' ? '#38BDF8' : '#334155'}
              strokeWidth={selectedId === 'lfo' ? '2' : '1.2'}
            />
            <text x="506" y="238" textAnchor="middle" fill="#E0F2FE" fontSize="11" fontWeight="600">Rounded-Triangle LFO</text>
            <text x="506" y="253" textAnchor="middle" fill="#7DD3FC" fontSize="9.5" className="font-mono">Rate · Depth Modulation</text>
          </g>

          {/* Block 6: Stereo Widening Matrix */}
          <g className={boxClass('matrix')} onClick={() => setSelectedId('matrix')}>
            <rect
              x="632"
              y="86"
              width="162"
              height="62"
              rx="6"
              fill={selectedId === 'matrix' ? '#1E2534' : '#151A25'}
              stroke={selectedId === 'matrix' ? '#F59E0B' : '#475569'}
              strokeWidth={selectedId === 'matrix' ? '2' : '1.2'}
            />
            <text x="713" y="110" textAnchor="middle" fill="#F1F5F9" fontSize="11.5" fontWeight="600">Stereo Output Matrix</text>
            <text x="713" y="126" textAnchor="middle" fill="#F59E0B" fontSize="9.5" className="font-mono">E. Level Blend (±Wet)</text>
            <text x="713" y="139" textAnchor="middle" fill="#94A3B8" fontSize="9" className="font-mono">10 ms JFET Bypass</text>
          </g>
        </svg>
      </div>

      {/* Active Stage Inspector Box */}
      <div className="mt-4 pt-4 border-t border-slate-800/80 grid md:grid-cols-3 gap-4 items-start">
        <div className="md:col-span-1">
          <div className="text-sm font-semibold text-amber-300">{activeBlock.title}</div>
          <div className="text-xs font-mono text-slate-400 mt-1">{activeBlock.spec}</div>
        </div>
        <p className="md:col-span-2 text-sm text-slate-300 leading-relaxed">{activeBlock.detail}</p>
      </div>
    </div>
  );
};
