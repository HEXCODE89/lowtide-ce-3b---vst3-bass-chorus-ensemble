import React, { useEffect, useRef, useState } from 'react';
import { BassChorusEngine, ChorusParams } from '../audio/bassChorusEngine';

interface LiveAudioScopeProps {
  engine: BassChorusEngine;
  params: ChorusParams;
  isPlaying: boolean;
}

type ScopeMode = 'spectrum' | 'lissajous';

export const LiveAudioScope: React.FC<LiveAudioScopeProps> = ({
  engine,
  params,
  isPlaying,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<ScopeMode>('spectrum');
  const [correlation, setCorrelation] = useState<number>(1.0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const timeL = new Float32Array(new ArrayBuffer(1024 * 4));
    const timeR = new Float32Array(new ArrayBuffer(1024 * 4));
    const freqBins = new Uint8Array(new ArrayBuffer(1024));

    let rafId = 0;
    let frameCount = 0;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.save();
      ctx.scale(1, 1);

      // Clean obsidian instrument surface
      ctx.fillStyle = '#0D1017';
      ctx.fillRect(0, 0, w, h);

      const { active, sampleRate } = engine.getTelemetry(timeL, timeR, freqBins);

      // Compute L/R phase correlation periodically
      let sumLR = 0;
      let sumLL = 0;
      let sumRR = 0;
      for (let i = 0; i < timeL.length; i++) {
        sumLR += timeL[i] * timeR[i];
        sumLL += timeL[i] * timeL[i];
        sumRR += timeR[i] * timeR[i];
      }
      const denom = Math.sqrt(sumLL * sumRR);
      const corr = active && denom > 1e-6 ? Math.max(-1, Math.min(1, sumLR / denom)) : 1.0;
      frameCount++;
      if (frameCount % 8 === 0) {
        setCorrelation(corr);
      }

      if (mode === 'spectrum') {
        const padX = 16 * dpr;
        const padTop = 18 * dpr;
        const padBottom = 26 * dpr;
        const plotW = w - padX * 2;
        const plotH = h - padTop - padBottom;

        // Log frequency axis helper: 25 Hz to 6000 Hz
        const minLog = Math.log10(25);
        const maxLog = Math.log10(6000);
        const freqToX = (hz: number) =>
          padX + ((Math.log10(Math.max(25, Math.min(6000, hz))) - minLog) / (maxLog - minLog)) * plotW;

        const xCross = freqToX(params.crossoverHz);

        // Sub-Bass Mono Anchor shaded band (< crossoverHz)
        ctx.fillStyle = 'rgba(245, 158, 11, 0.065)';
        ctx.fillRect(padX, padTop, Math.max(0, xCross - padX), plotH);

        // Frequency grid lines
        const gridFreqs = [30, 60, 120, 250, 500, 1000, 2000, 4000];
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
        ctx.lineWidth = 1 * dpr;
        ctx.font = `${10 * dpr}px "IBM Plex Mono", monospace`;
        ctx.fillStyle = '#64748B';
        ctx.textAlign = 'center';

        for (const f of gridFreqs) {
          const gx = freqToX(f);
          ctx.beginPath();
          ctx.moveTo(gx, padTop);
          ctx.lineTo(gx, padTop + plotH);
          ctx.stroke();
          ctx.fillText(f >= 1000 ? `${f / 1000}k` : `${f}`, gx, h - 8 * dpr);
        }

        // Horizontal dB lines
        for (let i = 1; i <= 3; i++) {
          const gy = padTop + (plotH * i) / 4;
          ctx.beginPath();
          ctx.moveTo(padX, gy);
          ctx.lineTo(padX + plotW, gy);
          ctx.stroke();
        }

        // LR4 Crossover Vertical Marker
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.5 * dpr;
        ctx.setLineDash([4 * dpr, 3 * dpr]);
        ctx.beginPath();
        ctx.moveTo(xCross, padTop);
        ctx.lineTo(xCross, padTop + plotH);
        ctx.stroke();
        ctx.setLineDash([]);

        // Zone Labels
        ctx.font = `${10 * dpr}px "IBM Plex Mono", monospace`;
        ctx.fillStyle = '#F59E0B';
        ctx.textAlign = 'left';
        ctx.fillText(`MONO SUB < ${params.crossoverHz} Hz`, padX + 6 * dpr, padTop + 12 * dpr);

        ctx.fillStyle = params.engaged ? '#38BDF8' : '#64748B';
        ctx.textAlign = 'right';
        ctx.fillText(
          params.engaged ? 'BBD STEREO CHORUS BAND' : 'BYPASSED (DRY FULL BAND)',
          padX + plotW - 6 * dpr,
          padTop + 12 * dpr
        );

        // Draw Live Spectrum Curve
        const nyquist = sampleRate / 2;
        const binHz = nyquist / freqBins.length;
        ctx.beginPath();
        let started = false;

        for (let px = 0; px <= plotW; px += 2 * dpr) {
          const normX = px / plotW;
          const hz = Math.pow(10, minLog + normX * (maxLog - minLog));
          const binIdx = Math.min(freqBins.length - 1, Math.max(1, Math.round(hz / binHz)));
          const amp = active ? freqBins[binIdx] / 255 : 0.03 * Math.exp(-Math.pow((hz - 90) / 140, 2));
          const x = padX + px;
          const y = padTop + plotH - amp * plotH * 0.9;
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }

        ctx.strokeStyle = params.engaged ? '#F59E0B' : '#94A3B8';
        ctx.lineWidth = 1.8 * dpr;
        ctx.stroke();

        // Subtle fill under curve
        ctx.lineTo(padX + plotW, padTop + plotH);
        ctx.lineTo(padX, padTop + plotH);
        ctx.closePath();
        const fillGrad = ctx.createLinearGradient(0, padTop, 0, padTop + plotH);
        fillGrad.addColorStop(0, params.engaged ? 'rgba(245, 158, 11, 0.24)' : 'rgba(148, 163, 184, 0.12)');
        fillGrad.addColorStop(1, 'rgba(13, 16, 23, 0)');
        ctx.fillStyle = fillGrad;
        ctx.fill();
      } else {
        // Stereo Lissajous Phase Vectorscope (Mid = vertical, Side = horizontal)
        const cx = w / 2;
        const cy = h / 2;
        const radius = Math.min(w, h) * 0.4;

        // Crosshair axes (M / S and L / R diagonals)
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 1 * dpr;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx, cy - radius);
        ctx.lineTo(cx, cy + radius);
        ctx.moveTo(cx - radius, cy);
        ctx.lineTo(cx + radius, cy);
        ctx.stroke();

        // Axis labels
        ctx.font = `${10 * dpr}px "IBM Plex Mono", monospace`;
        ctx.fillStyle = '#64748B';
        ctx.textAlign = 'center';
        ctx.fillText('MONO (+M)', cx, cy - radius - 6 * dpr);
        ctx.fillText('L', cx - radius * 0.78, cy - radius * 0.65);
        ctx.fillText('R', cx + radius * 0.78, cy - radius * 0.65);

        if (active) {
          ctx.beginPath();
          for (let i = 0; i < timeL.length; i += 2) {
            const l = timeL[i];
            const r = timeR[i];
            // Rotate 45 deg so vertical axis = mono sum (L+R), horizontal = stereo side (L-R)
            const side = (l - r) * 0.7071;
            const mid = (l + r) * 0.7071;
            const x = cx + side * radius * 1.45;
            const y = cy - mid * radius * 1.15;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = params.engaged && params.stereoMode === 'stereo' ? '#38BDF8' : '#F59E0B';
          ctx.lineWidth = 1.5 * dpr;
          ctx.stroke();
        } else {
          ctx.fillStyle = '#64748B';
          ctx.font = `${11 * dpr}px "IBM Plex Mono", monospace`;
          ctx.fillText('Press Audition Bassline to inspect live L/R phase field', cx, cy + 4 * dpr);
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [engine, mode, params.crossoverHz, params.engaged, params.stereoMode]);

  return (
    <div className="bg-[#11151E] border border-slate-800/90 rounded-lg p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">DSP Calibration Scope</h3>
          <p className="text-xs text-slate-400">
            {mode === 'spectrum'
              ? 'LR4 24 dB/oct frequency split protecting sub-bass fundamentals'
              : 'Stereo Mid/Side Lissajous field (Output A +Wet / Output B -Wet)'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-0.5 bg-[#0B0D12] border border-slate-800 rounded-md">
          <button
            type="button"
            onClick={() => setMode('spectrum')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'spectrum'
                ? 'bg-slate-800 text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Crossover FFT
          </button>
          <button
            type="button"
            onClick={() => setMode('lissajous')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'lissajous'
                ? 'bg-slate-800 text-sky-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Phase Scope
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className="w-full h-44 rounded border border-slate-800/80 block cursor-crosshair"
        aria-label="Real-time DSP frequency crossover and stereo phase visualizer"
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-4 text-xs font-mono tabular-nums text-slate-400">
        <div className="flex items-center gap-3">
          <span>
            LR4 Split: <strong className="text-amber-300">{params.crossoverHz} Hz</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Phase Corr:{' '}
            <strong className={correlation >= 0.45 ? 'text-emerald-400' : 'text-amber-300'}>
              {isPlaying ? `${correlation >= 0 ? '+' : ''}${correlation.toFixed(2)}` : '+1.00'}
            </strong>
          </span>
        </div>
        <span>
          {params.stereoMode === 'stereo' ? 'Out A (+W) / Out B (-W)' : 'Mono Sum Check (A+B)'}
        </span>
      </div>
    </div>
  );
};
