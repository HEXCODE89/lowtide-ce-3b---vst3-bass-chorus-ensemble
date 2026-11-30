import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChorusParams,
  depthNormalizedToMs,
  effectLevelToDb,
  lowFilterHzToNormalized,
  lowFilterNormalizedToHz,
  rateNormalizedToHz,
} from '../audio/bassChorusEngine';

export type PedalKnobId = 'effectLevel' | 'lowFilter' | 'rate' | 'depth';

interface StompboxPedalProps {
  params: ChorusParams;
  onChange: (patch: Partial<ChorusParams>) => void;
  onToggleBypass: () => void;
  onKnobInspect?: (info: { id: PedalKnobId; label: string; valueText: string } | null) => void;
}

interface KnobConfig {
  id: PedalKnobId;
  label: string;
  cx: number;
  cy: number;
  defaultNorm: number;
  getNorm: (p: ChorusParams) => number;
  toPatch: (norm: number) => Partial<ChorusParams>;
  formatValue: (p: ChorusParams) => string;
}

const KNOB_CONFIGS: KnobConfig[] = [
  {
    id: 'effectLevel',
    label: 'E. LEVEL',
    cx: 79,
    cy: 112,
    defaultNorm: 0.68,
    getNorm: (p) => p.effectLevel,
    toPatch: (norm) => ({ effectLevel: norm }),
    formatValue: (p) => `${Math.round(p.effectLevel * 100)}% (${effectLevelToDb(p.effectLevel)})`,
  },
  {
    id: 'lowFilter',
    label: 'LOW FILTER',
    cx: 153,
    cy: 112,
    defaultNorm: lowFilterHzToNormalized(120),
    getNorm: (p) => lowFilterHzToNormalized(p.crossoverHz),
    toPatch: (norm) => ({ crossoverHz: lowFilterNormalizedToHz(norm) }),
    formatValue: (p) => `${Math.round(p.crossoverHz)} Hz`,
  },
  {
    id: 'rate',
    label: 'RATE',
    cx: 227,
    cy: 112,
    defaultNorm: 0.46,
    getNorm: (p) => p.rate,
    toPatch: (norm) => ({ rate: norm }),
    formatValue: (p) => `${rateNormalizedToHz(p.rate).toFixed(2)} Hz`,
  },
  {
    id: 'depth',
    label: 'DEPTH',
    cx: 301,
    cy: 112,
    defaultNorm: 0.62,
    getNorm: (p) => p.depth,
    toPatch: (norm) => ({ depth: norm }),
    formatValue: (p) => `${Math.round(p.depth * 100)}% (±${depthNormalizedToMs(p.depth).toFixed(2)} ms)`,
  },
];

const FLUTE_ANGLES = Array.from({ length: 24 }, (_, i) => (i * 360) / 24);
const TICK_ANGLES = Array.from({ length: 11 }, (_, i) => -135 + i * 27);

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export const StompboxPedal: React.FC<StompboxPedalProps> = ({
  params,
  onChange,
  onToggleBypass,
  onKnobInspect,
}) => {
  const [activeKnob, setActiveKnob] = useState<PedalKnobId | null>(null);
  const [hoveredKnob, setHoveredKnob] = useState<PedalKnobId | null>(null);
  const [pedalPressed, setPedalPressed] = useState(false);
  const [ledBreath, setLedBreath] = useState(1);

  const dragStateRef = useRef<{
    knob: KnobConfig;
    startY: number;
    startNorm: number;
  } | null>(null);

  // Report hovered/active knob telemetry cleanly to parent dock
  useEffect(() => {
    if (!onKnobInspect) return;
    const focusId = activeKnob ?? hoveredKnob;
    if (!focusId) {
      onKnobInspect(null);
      return;
    }
    const cfg = KNOB_CONFIGS.find((k) => k.id === focusId);
    if (cfg) {
      onKnobInspect({ id: cfg.id, label: cfg.label, valueText: cfg.formatValue(params) });
    }
  }, [activeKnob, hoveredKnob, onKnobInspect, params]);

  // Subtle LFO rail breathing on the active red CHECK LED
  useEffect(() => {
    if (!params.engaged) {
      setLedBreath(0);
      return;
    }
    let rafId = 0;
    const startTime = performance.now();
    const animate = (now: number) => {
      const hz = rateNormalizedToHz(params.rate);
      const elapsed = (now - startTime) / 1000;
      const wave = 0.88 + 0.12 * Math.sin(elapsed * hz * Math.PI * 2);
      setLedBreath(wave);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [params.engaged, params.rate]);

  const handleKnobPointerDown = useCallback(
    (e: React.PointerEvent<SVGGElement>, knob: KnobConfig) => {
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      setActiveKnob(knob.id);
      dragStateRef.current = {
        knob,
        startY: e.clientY,
        startNorm: knob.getNorm(params),
      };
    },
    [params]
  );

  const handleKnobPointerMove = useCallback(
    (e: React.PointerEvent<SVGGElement>) => {
      const drag = dragStateRef.current;
      if (!drag) return;
      const deltaY = drag.startY - e.clientY;
      const sensitivity = e.shiftKey ? 1200 : 200;
      const next = clamp01(drag.startNorm + deltaY / sensitivity);
      onChange(drag.knob.toPatch(next));
    },
    [onChange]
  );

  const handleKnobPointerUp = useCallback((e: React.PointerEvent<SVGGElement>) => {
    if (dragStateRef.current) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      dragStateRef.current = null;
      setActiveKnob(null);
    }
  }, []);

  const handleKnobWheel = useCallback(
    (e: React.WheelEvent<SVGGElement>, knob: KnobConfig) => {
      e.preventDefault();
      const step = e.shiftKey ? 0.005 : 0.025;
      const dir = e.deltaY < 0 ? 1 : -1;
      const next = clamp01(knob.getNorm(params) + dir * step);
      onChange(knob.toPatch(next));
    },
    [onChange, params]
  );

  const handleKnobKeyDown = useCallback(
    (e: React.KeyboardEvent<SVGGElement>, knob: KnobConfig) => {
      const step = e.shiftKey ? 0.01 : 0.05;
      const cur = knob.getNorm(params);
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
        e.preventDefault();
        onChange(knob.toPatch(clamp01(cur + step)));
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
        e.preventDefault();
        onChange(knob.toPatch(clamp01(cur - step)));
      } else if (e.key === 'Home') {
        e.preventDefault();
        onChange(knob.toPatch(0));
      } else if (e.key === 'End') {
        e.preventDefault();
        onChange(knob.toPatch(1));
      } else if (e.key === '0' || e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        onChange(knob.toPatch(knob.defaultNorm));
      }
    },
    [onChange, params]
  );

  const toggleStereoMode = useCallback(() => {
    onChange({ stereoMode: params.stereoMode === 'stereo' ? 'mono' : 'stereo' });
  }, [onChange, params.stereoMode]);

  return (
    <div className="relative flex items-center justify-center select-none">
      {/* Photorealistic Light-Blue Boss Chorus Ensemble (LowTide CE-3B) Stompbox SVG */}
      <svg
        viewBox="0 0 380 618"
        className="w-auto h-[84vh] max-h-[740px] max-w-[92vw] drop-shadow-[0_28px_46px_rgba(0,0,0,0.85)]"
        role="group"
        aria-label="LowTide CE-3B — VST3 Bass Chorus Ensemble Stompbox Interface"
      >
        <defs>
          {/* Die-cast anodized metallic light-blue Boss Chorus Ensemble enclosure gradients */}
          <linearGradient id="chassisBody" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#A6DCFA" />
            <stop offset="22%" stopColor="#7CC4EC" />
            <stop offset="64%" stopColor="#58A9DC" />
            <stop offset="100%" stopColor="#357DB1" />
          </linearGradient>

          <linearGradient id="chassisHighlightRim" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E0F4FF" stopOpacity="0.92" />
            <stop offset="16%" stopColor="#8FD0F5" stopOpacity="0.52" />
            <stop offset="85%" stopColor="#1D4F78" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#10324F" stopOpacity="0.96" />
          </linearGradient>

          <linearGradient id="knobDeckRecess" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3F88BC" />
            <stop offset="16%" stopColor="#63B2E2" />
            <stop offset="86%" stopColor="#7DC6EE" />
            <stop offset="100%" stopColor="#99D6F7" />
          </linearGradient>

          <linearGradient id="midBridgeFace" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8BD0F5" />
            <stop offset="50%" stopColor="#68B6E4" />
            <stop offset="100%" stopColor="#4692C6" />
          </linearGradient>

          <linearGradient id="treadleLip" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#8ACFF5" />
            <stop offset="48%" stopColor="#5DACE0" />
            <stop offset="100%" stopColor="#2F72A5" />
          </linearGradient>

          {/* Vulcanized rubber treadle surface */}
          <linearGradient id="rubberPad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#262A33" />
            <stop offset="18%" stopColor="#1B1F26" />
            <stop offset="85%" stopColor="#14171D" />
            <stop offset="100%" stopColor="#0F1116" />
          </linearGradient>

          {/* Machined nickel / brushed aluminum gradients */}
          <linearGradient id="nickelHardware" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E2E8F0" />
            <stop offset="30%" stopColor="#94A3B8" />
            <stop offset="55%" stopColor="#CBD5E1" />
            <stop offset="80%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>

          <linearGradient id="thumbscrewMetal" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="22%" stopColor="#CBD5E1" />
            <stop offset="48%" stopColor="#F8FAFC" />
            <stop offset="76%" stopColor="#64748B" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>

          {/* Spun aluminum knob top cap (classic Boss silver-capped metallic top) */}
          <radialGradient id="knobCapMetal" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="38%" stopColor="#D6E4F0" />
            <stop offset="72%" stopColor="#8FA3B8" />
            <stop offset="100%" stopColor="#4C6075" />
          </radialGradient>

          {/* Ribbed black Boss knob skirt */}
          <radialGradient id="knobSkirtDark" cx="36%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#3A414E" />
            <stop offset="45%" stopColor="#1D2129" />
            <stop offset="100%" stopColor="#0C0E12" />
          </radialGradient>

          {/* Red CHECK LED optical gradients */}
          <radialGradient id="ledActiveCore" cx="42%" cy="36%" r="58%">
            <stop offset="0%" stopColor="#FFF1F2" />
            <stop offset="25%" stopColor="#FF5252" />
            <stop offset="62%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#7F1D1D" />
          </radialGradient>

          <radialGradient id="ledOffGlass" cx="38%" cy="34%" r="62%">
            <stop offset="0%" stopColor="#7F1D1D" />
            <stop offset="45%" stopColor="#450A0A" />
            <stop offset="100%" stopColor="#1C0404" />
          </radialGradient>

          <radialGradient id="ledOpticalBloom" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#EF4444" stopOpacity="0.9" />
            <stop offset="42%" stopColor="#DC2626" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#DC2626" stopOpacity="0" />
          </radialGradient>

          {/* Subtle metallic powder-coat micro-flake grain */}
          <filter id="powderGrain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.88" numOctaves="3" stitchTiles="stitch" result="noise" />
            <feColorMatrix type="saturate" values="0" in="noise" result="grayNoise" />
            <feComponentTransfer in="grayNoise" result="faintNoise">
              <feFuncA type="linear" slope="0.055" />
            </feComponentTransfer>
            <feComposite in="faintNoise" in2="SourceGraphic" operator="in" />
          </filter>

          <filter id="knobDropShadow" x="-28%" y="-22%" width="165%" height="165%">
            <feDropShadow dx="3" dy="7" stdDeviation="4.8" floodColor="#071829" floodOpacity="0.58" />
          </filter>

          <filter id="treadleShadow" x="-10%" y="-10%" width="125%" height="130%">
            <feDropShadow
              dx="0"
              dy={pedalPressed ? '2' : '7'}
              stdDeviation={pedalPressed ? '2' : '5'}
              floodColor="#061421"
              floodOpacity="0.72"
            />
          </filter>
        </defs>

        {/* Top 9V DC Power Jack Barrel */}
        <g aria-hidden="true">
          <rect x="171" y="4" width="38" height="16" rx="3" fill="#181A1F" stroke="#334155" strokeWidth="1" />
          <rect x="177" y="7" width="26" height="6" rx="1.5" fill="#0A0C10" />
          <circle cx="190" cy="10" r="2.2" fill="#94A3B8" />
        </g>

        {/* Left Side 1/4" Output Jacks (Output A Mono & Output B Stereo Ensemble) */}
        <g aria-hidden="true">
          {/* Output A (Mono) Jack */}
          <rect x="11" y="198" width="16" height="44" rx="2" fill="url(#nickelHardware)" stroke="#0F172A" strokeWidth="1" />
          <rect x="4" y="205" width="8" height="30" rx="1.5" fill="url(#nickelHardware)" stroke="#0F172A" strokeWidth="0.8" />
          <line x1="15" y1="204" x2="23" y2="204" stroke="#334155" strokeWidth="1" />
          <line x1="15" y1="236" x2="23" y2="236" stroke="#334155" strokeWidth="1" />

          {/* Output B (Stereo Ensemble) Jack */}
          <rect x="11" y="274" width="16" height="44" rx="2" fill="url(#nickelHardware)" stroke="#0F172A" strokeWidth="1" />
          <rect x="4" y="281" width="8" height="30" rx="1.5" fill="url(#nickelHardware)" stroke="#0F172A" strokeWidth="0.8" />
          {params.stereoMode === 'stereo' && (
            <rect x="10" y="278" width="2.5" height="36" rx="1" fill="#38BDF8" opacity="0.92" />
          )}
        </g>

        {/* Right Side 1/4" Input Jack */}
        <g aria-hidden="true">
          <rect x="353" y="232" width="16" height="46" rx="2" fill="url(#nickelHardware)" stroke="#0F172A" strokeWidth="1" />
          <rect x="368" y="239" width="8" height="32" rx="1.5" fill="url(#nickelHardware)" stroke="#0F172A" strokeWidth="0.8" />
          <line x1="357" y1="239" x2="365" y2="239" stroke="#334155" strokeWidth="1" />
          <line x1="357" y1="271" x2="365" y2="271" stroke="#334155" strokeWidth="1" />
        </g>

        {/* Main Die-Cast Light-Blue Aluminum Enclosure Outer Shell */}
        <rect
          x="26"
          y="16"
          width="328"
          height="584"
          rx="20"
          fill="url(#chassisBody)"
          stroke="url(#chassisHighlightRim)"
          strokeWidth="3.5"
        />

        {/* Metallic Powder-Coat Micro-Grain Overlay */}
        <rect
          x="28"
          y="18"
          width="324"
          height="580"
          rx="18"
          fill="#FFFFFF"
          filter="url(#powderGrain)"
          pointerEvents="none"
        />

        {/* Top Inner Bevel Specular Line */}
        <rect
          x="33"
          y="23"
          width="314"
          height="570"
          rx="15"
          fill="none"
          stroke="#E0F2FE"
          strokeOpacity="0.45"
          strokeWidth="1.2"
          pointerEvents="none"
        />

        {/* Upper Sloped Recessed Control Deck */}
        <rect
          x="42"
          y="34"
          width="296"
          height="160"
          rx="11"
          fill="url(#knobDeckRecess)"
          stroke="#225B87"
          strokeWidth="2"
        />
        <line x1="50" y1="193" x2="330" y2="193" stroke="#E0F4FF" strokeOpacity="0.58" strokeWidth="1.2" />

        {/* Crisp Top Silkscreen Model Header (High-Contrast Deep Navy on Light Blue) */}
        <text
          x="190"
          y="55"
          textAnchor="middle"
          fill="#0B2239"
          fillOpacity="0.92"
          fontSize="10"
          fontWeight="600"
          letterSpacing="2.4"
          className="font-mono"
        >
          BASS CHORUS ENSEMBLE · CE-3B
        </text>

        {/* Four Interactive Boss-Style Chorus Ensemble Rotary Knobs */}
        {KNOB_CONFIGS.map((knob) => {
          const norm = knob.getNorm(params);
          const angle = -135 + norm * 270;
          const isFocused = activeKnob === knob.id || hoveredKnob === knob.id;

          return (
            <g
              key={knob.id}
              role="slider"
              tabIndex={0}
              aria-label={knob.label}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(norm * 100)}
              aria-valuetext={knob.formatValue(params)}
              className="cursor-ns-resize outline-none focus-visible:opacity-100"
              onPointerDown={(e) => handleKnobPointerDown(e, knob)}
              onPointerMove={handleKnobPointerMove}
              onPointerUp={handleKnobPointerUp}
              onPointerCancel={handleKnobPointerUp}
              onPointerEnter={() => setHoveredKnob(knob.id)}
              onPointerLeave={() => setHoveredKnob((prev) => (prev === knob.id ? null : prev))}
              onDoubleClick={() => onChange(knob.toPatch(knob.defaultNorm))}
              onWheel={(e) => handleKnobWheel(e, knob)}
              onKeyDown={(e) => handleKnobKeyDown(e, knob)}
            >
              {/* Calibrated Radial Scale Ticks around Knob */}
              {TICK_ANGLES.map((tickDeg, idx) => {
                const rad = ((tickDeg - 90) * Math.PI) / 180;
                const rInner = 29.5;
                const rOuter = idx === 0 || idx === 5 || idx === 10 ? 34.5 : 32.5;
                const x1 = knob.cx + Math.cos(rad) * rInner;
                const y1 = knob.cy + Math.sin(rad) * rInner;
                const x2 = knob.cx + Math.cos(rad) * rOuter;
                const y2 = knob.cy + Math.sin(rad) * rOuter;
                return (
                  <line
                    key={tickDeg}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#0A2138"
                    strokeOpacity={idx === 0 || idx === 5 || idx === 10 ? 0.88 : 0.52}
                    strokeWidth={idx === 0 || idx === 5 || idx === 10 ? 1.45 : 0.95}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Focus / Active Precision Ring */}
              {isFocused && (
                <circle
                  cx={knob.cx}
                  cy={knob.cy}
                  r="36.2"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.92"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
              )}

              {/* Rotating Physical Boss Knob Assembly */}
              <g filter="url(#knobDropShadow)">
                {/* Base Contact Skirt Ring */}
                <circle cx={knob.cx} cy={knob.cy} r="25.8" fill="#0B0E14" />

                <g transform={`rotate(${angle} ${knob.cx} ${knob.cy})`}>
                  {/* 24-Flute Knurled Obsidian Skirt */}
                  <circle cx={knob.cx} cy={knob.cy} r="24.2" fill="url(#knobSkirtDark)" stroke="#090B0E" strokeWidth="1" />
                  {FLUTE_ANGLES.map((fDeg) => {
                    const rad = (fDeg * Math.PI) / 180;
                    const x1 = knob.cx + Math.cos(rad) * 18.2;
                    const y1 = knob.cy + Math.sin(rad) * 18.2;
                    const x2 = knob.cx + Math.cos(rad) * 23.9;
                    const y2 = knob.cy + Math.sin(rad) * 23.9;
                    return (
                      <line
                        key={fDeg}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#64748B"
                        strokeOpacity="0.44"
                        strokeWidth="1.4"
                      />
                    );
                  })}

                  {/* Inner Machined Chamfer Ring */}
                  <circle
                    cx={knob.cx}
                    cy={knob.cy}
                    r="17.8"
                    fill="#12161E"
                    stroke="#334155"
                    strokeWidth="0.9"
                  />

                  {/* Brushed Aluminum Top Cap */}
                  <circle
                    cx={knob.cx}
                    cy={knob.cy}
                    r="15.4"
                    fill="url(#knobCapMetal)"
                    stroke="#F1F5F9"
                    strokeOpacity="0.72"
                    strokeWidth="0.85"
                  />

                  {/* Subtle Spun Lathe Concentric Grooves */}
                  <circle cx={knob.cx} cy={knob.cy} r="10.6" fill="none" stroke="#64748B" strokeOpacity="0.24" strokeWidth="0.55" />
                  <circle cx={knob.cx} cy={knob.cy} r="5.8" fill="none" stroke="#64748B" strokeOpacity="0.22" strokeWidth="0.55" />

                  {/* Signature White Silkscreen Pointer Line */}
                  <line
                    x1={knob.cx}
                    y1={knob.cy - 22.8}
                    x2={knob.cx}
                    y2={knob.cy - 5.6}
                    stroke="#FFFFFF"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  <line
                    x1={knob.cx}
                    y1={knob.cy - 22.8}
                    x2={knob.cx}
                    y2={knob.cy - 5.6}
                    stroke="#0F172A"
                    strokeOpacity="0.24"
                    strokeWidth="0.55"
                  />
                </g>
              </g>

              {/* High-Contrast Silkscreen Control Legend below Knob */}
              <text
                x={knob.cx}
                y="174"
                textAnchor="middle"
                fill="#091D33"
                fontSize="9.8"
                fontWeight="700"
                letterSpacing="1.0"
                className="font-display"
              >
                {knob.label}
              </text>
            </g>
          );
        })}

        {/* Middle Deck: Recessed CHECK LED & Silkscreen Jack Legends */}
        <g>
          <rect
            x="42"
            y="206"
            width="296"
            height="92"
            rx="6"
            fill="url(#midBridgeFace)"
            stroke="#2B6A99"
            strokeWidth="1.2"
          />
          <line x1="46" y1="208" x2="334" y2="208" stroke="#E0F4FF" strokeOpacity="0.48" strokeWidth="1" />

          {/* Left I/O Legends */}
          <text x="54" y="226" fill="#091D33" fontSize="8.5" fontWeight="700" letterSpacing="0.8" className="font-mono">
            ◄ OUTPUT A
          </text>
          <text x="64" y="237" fill="#0C2A47" fillOpacity="0.85" fontSize="7.5" fontWeight="600" className="font-mono">
            (MONO)
          </text>

          {/* Interactive Output B Stereo Toggle Legend */}
          <g
            role="button"
            tabIndex={0}
            aria-pressed={params.stereoMode === 'stereo'}
            aria-label="Toggle Output B Stereo Ensemble Routing"
            className="cursor-pointer outline-none"
            onClick={toggleStereoMode}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                toggleStereoMode();
              }
            }}
          >
            <rect x="49" y="272" width="90" height="22" rx="3" fill="transparent" />
            <text
              x="54"
              y="285"
              fill="#091D33"
              fillOpacity={params.stereoMode === 'stereo' ? 1 : 0.55}
              fontSize="8.5"
              fontWeight="700"
              letterSpacing="0.8"
              className="font-mono"
            >
              ◄ OUTPUT B
            </text>
            <text
              x="64"
              y="294"
              fill="#0C2A47"
              fillOpacity={params.stereoMode === 'stereo' ? 0.92 : 0.5}
              fontSize="7"
              fontWeight="600"
              className="font-mono"
            >
              {params.stereoMode === 'stereo' ? '(STEREO ON)' : '(MONO SUM)'}
            </text>
          </g>

          {/* Right I/O Legend */}
          <text x="326" y="259" textAnchor="end" fill="#091D33" fontSize="8.5" fontWeight="700" letterSpacing="0.8" className="font-mono">
            INPUT ◄
          </text>

          {/* CHECK Label */}
          <text
            x="190"
            y="228"
            textAnchor="middle"
            fill="#091D33"
            fontSize="10"
            fontWeight="700"
            letterSpacing="2"
            className="font-mono"
          >
            CHECK
          </text>

          {/* Recessed Chrome LED Bezel */}
          <circle cx="190" cy="256" r="14.5" fill="#183A57" stroke="#CBEBFB" strokeOpacity="0.5" strokeWidth="1" />
          <circle cx="190" cy="256" r="11.5" fill="url(#nickelHardware)" stroke="#0F172A" strokeWidth="1" />
          <circle cx="190" cy="256" r="9.2" fill="#110404" />

          {/* Active Optical Bloom Halo */}
          {params.engaged && (
            <circle
              cx="190"
              cy="256"
              r="34"
              fill="url(#ledOpticalBloom)"
              opacity={ledBreath}
              pointerEvents="none"
            />
          )}

          {/* Ruby Polycarbonate LED Dome */}
          <circle
            cx="190"
            cy="256"
            r="8.2"
            fill={params.engaged ? 'url(#ledActiveCore)' : 'url(#ledOffGlass)'}
            opacity={params.engaged ? 0.92 + ledBreath * 0.08 : 1}
          />
          {/* Overhead Specular Glass Glint */}
          <ellipse cx="187.4" cy="253.2" rx="2.7" ry="1.7" fill="#FFFFFF" opacity={params.engaged ? 0.8 : 0.28} />
        </g>

        {/* Lower Hinged Foot Pedal Switch Assembly */}
        <g
          role="button"
          tabIndex={0}
          aria-pressed={params.engaged}
          aria-label={params.engaged ? 'Bypass Bass Chorus Ensemble Footswitch' : 'Engage Bass Chorus Ensemble Footswitch'}
          className="cursor-pointer outline-none"
          onMouseDown={() => setPedalPressed(true)}
          onMouseUp={() => {
            setPedalPressed(false);
            onToggleBypass();
          }}
          onMouseLeave={() => setPedalPressed(false)}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              setPedalPressed(true);
              onToggleBypass();
              window.setTimeout(() => setPedalPressed(false), 120);
            }
          }}
        >
          {/* Recessed Hinge Well */}
          <rect x="40" y="308" width="300" height="276" rx="14" fill="#184266" />
          {/* Side Pivot Pin Hints */}
          <rect x="33" y="328" width="7" height="14" rx="1.5" fill="#181A1F" />
          <rect x="340" y="328" width="7" height="14" rx="1.5" fill="#181A1F" />

          {/* Moving Hinged Treadle Plate */}
          <g transform={`translate(0, ${pedalPressed ? 3 : 0})`} filter="url(#treadleShadow)">
            {/* Cast Light-Blue Treadle Frame */}
            <rect
              x="44"
              y="312"
              width="292"
              height="266"
              rx="12"
              fill="url(#treadleLip)"
              stroke="#C4E8FC"
              strokeOpacity="0.62"
              strokeWidth="1.5"
            />

            {/* Vulcanized Ribbed Rubber Treadle Pad */}
            <rect
              x="54"
              y="322"
              width="272"
              height="218"
              rx="9"
              fill="url(#rubberPad)"
              stroke="#090C11"
              strokeWidth="2"
            />

            {/* Upper Rubber Traction Grooves */}
            {[336, 344, 352, 360, 368].map((yPos) => (
              <line
                key={yPos}
                x1="66"
                y1={yPos}
                x2="314"
                y2={yPos}
                stroke="#2E3542"
                strokeWidth="2"
                strokeLinecap="round"
              />
            ))}

            {/* Central Recessed Rubber Nameplate */}
            <rect
              x="68"
              y="386"
              width="244"
              height="90"
              rx="5"
              fill="#12161E"
              stroke="#2C3544"
              strokeWidth="1.2"
            />
            <text
              x="190"
              y="420"
              textAnchor="middle"
              fill="#E8F6FF"
              fontSize="20.5"
              fontWeight="700"
              letterSpacing="1.2"
              className="font-display"
            >
              Chorus Ensemble
            </text>
            <line x1="90" y1="434" x2="290" y2="434" stroke="#62B7E8" strokeOpacity="0.72" strokeWidth="1.3" />
            <text
              x="190"
              y="455"
              textAnchor="middle"
              fill="#8DD0F5"
              fontSize="10.2"
              fontWeight="600"
              letterSpacing="2.2"
              className="font-mono"
            >
              LOWTIDE CE-3B · BASS
            </text>

            {/* Lower Rubber Traction Grooves */}
            {[494, 502, 510, 518, 526].map((yPos) => (
              <line
                key={yPos}
                x1="66"
                y1={yPos}
                x2="314"
                y2={yPos}
                stroke="#2E3542"
                strokeWidth="2"
                strokeLinecap="round"
              />
            ))}

            {/* Lower Cast Edge State Legend & Knurled Thumbscrew */}
            <text
              x="190"
              y="557"
              textAnchor="middle"
              fill="#0A223A"
              fillOpacity="0.82"
              fontSize="8.3"
              fontWeight="600"
              letterSpacing="1.5"
              className="font-mono"
            >
              {params.engaged ? 'ENSEMBLE ENGAGED — CLICK TO BYPASS' : 'BUFFERED BYPASS — CLICK TO ENGAGE'}
            </text>

            {/* Signature Silver Knurled Thumbscrew */}
            <rect x="172" y="570" width="36" height="19" rx="4" fill="url(#thumbscrewMetal)" stroke="#0F172A" strokeWidth="1" />
            {[177, 181, 185, 189, 193, 197, 201, 204].map((xKnurl) => (
              <line
                key={xKnurl}
                x1={xKnurl}
                y1="572"
                x2={xKnurl}
                y2="587"
                stroke="#1E293B"
                strokeOpacity="0.48"
                strokeWidth="1.1"
              />
            ))}
          </g>
        </g>
      </svg>
    </div>
  );
};
