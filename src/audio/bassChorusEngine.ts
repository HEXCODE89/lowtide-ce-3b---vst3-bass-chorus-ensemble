export type BassPatternId = 'pbass' | 'postpunk' | 'slap' | 'drone';
export type EnsembleVoicing = 'ensemble' | 'dimension';

export interface ChorusParams {
  /** Normalized 0..1 -> Effect wet ensemble mix level */
  effectLevel: number;
  /** Normalized 0..1 -> LFO rate 0.15 Hz to 6.0 Hz (exponential taper) */
  rate: number;
  /** Normalized 0..1 -> Dual-BBD modulation sweep depth */
  depth: number;
  /** Active (true) vs buffered bypass (false) */
  engaged: boolean;
  /** LR4 Low Filter crossover frequency in Hz (60..280, default 120) */
  crossoverHz: number;
  /** Stereo output wiring: stereo (Out A / Out B dual ensemble) vs mono sum check */
  stereoMode: 'stereo' | 'mono';
  /** Ensemble voicing: classic CE-3B dual-BBD ensemble vs deep cross-modulated dimension */
  ensembleVoicing?: EnsembleVoicing;
}

export interface BassPatternMeta {
  id: BassPatternId;
  label: string;
  bpm: number;
  tuning: string;
}

export const BASS_PATTERNS: BassPatternMeta[] = [
  { id: 'pbass', label: 'P-Bass Groove', bpm: 102, tuning: 'E Standard' },
  { id: 'postpunk', label: '80s Picked 8ths', bpm: 126, tuning: 'E Standard' },
  { id: 'slap', label: 'Funk Thumb & Pop', bpm: 108, tuning: 'E Standard' },
  { id: 'drone', label: '5-String Low B', bpm: 78, tuning: 'Low B0 (30.9 Hz)' },
];

export const LOW_FILTER_MIN_HZ = 60;
export const LOW_FILTER_MAX_HZ = 280;

export function rateNormalizedToHz(norm: number): number {
  const clamped = Math.max(0, Math.min(1, norm));
  return 0.15 * Math.pow(40, clamped); // 0.15 Hz -> 6.00 Hz
}

export function effectLevelToDb(norm: number): string {
  if (norm <= 0.005) return '-inf dB';
  const db = 20 * Math.log10(norm);
  return `${db >= 0 ? '+' : ''}${db.toFixed(1)} dB`;
}

export function depthNormalizedToMs(norm: number): number {
  const clamped = Math.max(0, Math.min(1, norm));
  return 0.4 + clamped * 4.8; // ±0.40 ms to ±5.20 ms dual-BBD excursion
}

export function lowFilterNormalizedToHz(norm: number): number {
  const clamped = Math.max(0, Math.min(1, norm));
  // Logarithmic sweep 60 Hz -> 280 Hz
  return Math.round(LOW_FILTER_MIN_HZ * Math.pow(LOW_FILTER_MAX_HZ / LOW_FILTER_MIN_HZ, clamped));
}

export function lowFilterHzToNormalized(hz: number): number {
  const clamped = Math.max(LOW_FILTER_MIN_HZ, Math.min(LOW_FILTER_MAX_HZ, hz));
  return Math.log(clamped / LOW_FILTER_MIN_HZ) / Math.log(LOW_FILTER_MAX_HZ / LOW_FILTER_MIN_HZ);
}

function makeAnalogWarmthCurve(): Float32Array<ArrayBuffer> {
  const samples = 2048;
  const buffer = new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT);
  const curve = new Float32Array(buffer);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    // Subtle BBD compander & JFET even/odd harmonic asymmetry
    const asymmetric = x + 0.075 * x * x;
    curve[i] = Math.tanh(asymmetric * 1.38) / Math.tanh(1.38);
  }
  return curve;
}

function createRoundedTriangleWave(ctx: AudioContext): PeriodicWave {
  // Fourier series of a capacitor-rounded triangle wave (Boss CE-series LFO shape)
  const harmonics = 16;
  const real = new Float32Array(harmonics);
  const imag = new Float32Array(harmonics);
  for (let n = 1; n < harmonics; n += 2) {
    const sign = ((n - 1) / 2) % 2 === 0 ? 1 : -1;
    const amp = sign / Math.pow(n, 2.35);
    imag[n] = amp;
  }
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

interface NoteStep {
  freq: number;
  durSteps: number;
  vel: number;
  accent?: boolean;
  pop?: boolean;
}

const PATTERN_SEQUENCES: Record<BassPatternId, NoteStep[]> = {
  pbass: [
    { freq: 41.2, durSteps: 1.8, vel: 0.95 }, // E1
    { freq: 0, durSteps: 0.2, vel: 0 },
    { freq: 41.2, durSteps: 0.9, vel: 0.72 },
    { freq: 55.0, durSteps: 0.9, vel: 0.85 }, // A1
    { freq: 61.74, durSteps: 1.6, vel: 0.92 }, // B1
    { freq: 0, durSteps: 0.4, vel: 0 },
    { freq: 73.42, durSteps: 1.0, vel: 0.86 }, // D2
    { freq: 82.41, durSteps: 1.5, vel: 0.94, accent: true }, // E2
    { freq: 73.42, durSteps: 0.8, vel: 0.78 },
    { freq: 61.74, durSteps: 1.0, vel: 0.84 },
    { freq: 55.0, durSteps: 1.5, vel: 0.88 },
    { freq: 49.0, durSteps: 1.0, vel: 0.8 }, // G1
    { freq: 41.2, durSteps: 1.8, vel: 0.92 },
    { freq: 49.0, durSteps: 0.7, vel: 0.72 },
    { freq: 55.0, durSteps: 0.9, vel: 0.82 },
    { freq: 61.74, durSteps: 0.9, vel: 0.85 },
  ],
  postpunk: [
    { freq: 82.41, durSteps: 0.85, vel: 0.9, accent: true }, // E2
    { freq: 82.41, durSteps: 0.85, vel: 0.78 },
    { freq: 98.0, durSteps: 0.85, vel: 0.86 }, // G2
    { freq: 110.0, durSteps: 0.85, vel: 0.92, accent: true }, // A2
    { freq: 123.47, durSteps: 0.85, vel: 0.88 }, // B2
    { freq: 110.0, durSteps: 0.85, vel: 0.8 },
    { freq: 98.0, durSteps: 0.85, vel: 0.84 },
    { freq: 82.41, durSteps: 0.85, vel: 0.82 },
    { freq: 65.41, durSteps: 0.85, vel: 0.92, accent: true }, // C2
    { freq: 65.41, durSteps: 0.85, vel: 0.78 },
    { freq: 73.42, durSteps: 0.85, vel: 0.85 }, // D2
    { freq: 82.41, durSteps: 0.85, vel: 0.9, accent: true }, // E2
    { freq: 98.0, durSteps: 0.85, vel: 0.86 },
    { freq: 82.41, durSteps: 0.85, vel: 0.8 },
    { freq: 73.42, durSteps: 0.85, vel: 0.84 },
    { freq: 61.74, durSteps: 0.85, vel: 0.88 }, // B1
  ],
  slap: [
    { freq: 41.2, durSteps: 0.7, vel: 1.0, accent: true },
    { freq: 0, durSteps: 0.5, vel: 0 },
    { freq: 164.81, durSteps: 0.5, vel: 0.95, pop: true }, // E3 pop
    { freq: 41.2, durSteps: 0.7, vel: 0.92 },
    { freq: 55.0, durSteps: 0.8, vel: 0.88 },
    { freq: 146.83, durSteps: 0.5, vel: 0.9, pop: true }, // D3 pop
    { freq: 61.74, durSteps: 0.7, vel: 0.9 },
    { freq: 0, durSteps: 0.5, vel: 0 },
    { freq: 49.0, durSteps: 0.75, vel: 0.96, accent: true },
    { freq: 196.0, durSteps: 0.5, vel: 0.94, pop: true }, // G3 pop
    { freq: 55.0, durSteps: 0.7, vel: 0.88 },
    { freq: 61.74, durSteps: 0.75, vel: 0.9 },
    { freq: 41.2, durSteps: 0.8, vel: 0.98, accent: true },
    { freq: 164.81, durSteps: 0.45, vel: 0.88, pop: true },
    { freq: 73.42, durSteps: 0.8, vel: 0.86 },
    { freq: 61.74, durSteps: 0.7, vel: 0.84 },
  ],
  drone: [
    { freq: 30.87, durSteps: 7.5, vel: 1.0, accent: true }, // B0
    { freq: 41.2, durSteps: 7.5, vel: 0.96 }, // E1
    { freq: 46.25, durSteps: 7.5, vel: 0.94 }, // F#1
    { freq: 61.74, durSteps: 7.5, vel: 0.96, accent: true }, // B1
  ],
};

export class BassChorusEngine {
  private ctx: AudioContext | null = null;
  private inputBus: GainNode | null = null;

  // LR4 24 dB/oct Low Filter Crossover Nodes
  private lp1: BiquadFilterNode | null = null;
  private lp2: BiquadFilterNode | null = null;
  private hp1: BiquadFilterNode | null = null;
  private hp2: BiquadFilterNode | null = null;

  // CE-3B Dual-Voice Analog BBD Ensemble Nodes (Voice A + Voice B)
  private bbdPreShaper: WaveShaperNode | null = null;
  private ensembleAirShelf: BiquadFilterNode | null = null;

  private bbdDelayA: DelayNode | null = null;
  private bbdDelayB: DelayNode | null = null;
  private bbdFeedbackA: GainNode | null = null;
  private bbdFeedbackB: GainNode | null = null;
  private bbdAntiAliasA: BiquadFilterNode | null = null;
  private bbdAntiAliasB: BiquadFilterNode | null = null;

  // Dual Ensemble LFOs (Primary Rounded Triangle + Secondary Slow Detuned Ensemble LFO)
  private lfoPrimary: OscillatorNode | null = null;
  private lfoSecondary: OscillatorNode | null = null;
  private lfoDepthA: GainNode | null = null;
  private lfoDepthB: GainNode | null = null;
  private lfoSecDepthA: GainNode | null = null;
  private lfoSecDepthB: GainNode | null = null;

  // Stereo Ensemble Output Matrix & Clickless Bypass
  private wetGainAL: GainNode | null = null;
  private wetGainAR: GainNode | null = null;
  private wetGainBL: GainNode | null = null;
  private wetGainBR: GainNode | null = null;
  private masterGain: GainNode | null = null;

  // Telemetry Analysers
  private analyserL: AnalyserNode | null = null;
  private analyserR: AnalyserNode | null = null;
  private analyserMono: AnalyserNode | null = null;

  // Short noise buffer for bass string pluck / pick attack realism
  private noiseBuffer: AudioBuffer | null = null;

  private isPlaying = false;
  private pattern: BassPatternId = 'pbass';
  private stepIndex = 0;
  private schedulerTimer: number | null = null;
  private nextNoteTime = 0;
  private currentParams: ChorusParams;

  constructor(initialParams: ChorusParams) {
    this.currentParams = { ...initialParams };
  }

  private createPluckNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * 0.04);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.exp((-i / len) * 6.5);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    return buf;
  }

  private ensureContext(): AudioContext {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    }

    const ctx = new AudioContext();
    this.ctx = ctx;
    this.noiseBuffer = this.createPluckNoiseBuffer(ctx);

    this.inputBus = ctx.createGain();
    this.inputBus.gain.value = 0.84;

    // 1. Phase-Coherent LR4 24 dB/oct Low Filter Crossover (Q = 1/sqrt(2))
    const qButterworth = Math.SQRT1_2;
    this.lp1 = ctx.createBiquadFilter();
    this.lp1.type = 'lowpass';
    this.lp1.Q.value = qButterworth;

    this.lp2 = ctx.createBiquadFilter();
    this.lp2.type = 'lowpass';
    this.lp2.Q.value = qButterworth;

    this.hp1 = ctx.createBiquadFilter();
    this.hp1.type = 'highpass';
    this.hp1.Q.value = qButterworth;

    this.hp2 = ctx.createBiquadFilter();
    this.hp2.type = 'highpass';
    this.hp2.Q.value = qButterworth;

    this.inputBus.connect(this.lp1);
    this.lp1.connect(this.lp2);

    this.inputBus.connect(this.hp1);
    this.hp1.connect(this.hp2);

    // 2. Boss CE-3B Dual-Voice Analog BBD Ensemble Engine (High Band Only)
    this.bbdPreShaper = ctx.createWaveShaper();
    this.bbdPreShaper.curve = makeAnalogWarmthCurve();
    this.bbdPreShaper.oversample = '2x';

    // Signature CE-5 / CE-3B glassy ensemble air shelf pre-BBD
    this.ensembleAirShelf = ctx.createBiquadFilter();
    this.ensembleAirShelf.type = 'highshelf';
    this.ensembleAirShelf.frequency.value = 1850;
    this.ensembleAirShelf.gain.value = 2.4;

    this.hp2.connect(this.bbdPreShaper);
    this.bbdPreShaper.connect(this.ensembleAirShelf);

    // Voice A: Primary MN3007 1024-stage BBD line (7.2 ms nominal center)
    this.bbdDelayA = ctx.createDelay(0.06);
    this.bbdDelayA.delayTime.value = 0.0072;

    this.bbdAntiAliasA = ctx.createBiquadFilter();
    this.bbdAntiAliasA.type = 'lowpass';
    this.bbdAntiAliasA.frequency.value = 5100;
    this.bbdAntiAliasA.Q.value = 0.82;

    this.bbdFeedbackA = ctx.createGain();
    this.bbdFeedbackA.gain.value = 0.14;

    this.ensembleAirShelf.connect(this.bbdDelayA);
    this.bbdDelayA.connect(this.bbdAntiAliasA);
    this.bbdAntiAliasA.connect(this.bbdFeedbackA);
    this.bbdFeedbackA.connect(this.bbdDelayA);

    // Voice B: Secondary Ensemble BBD line (11.6 ms nominal center for dimensional thickness)
    this.bbdDelayB = ctx.createDelay(0.06);
    this.bbdDelayB.delayTime.value = 0.0116;

    this.bbdAntiAliasB = ctx.createBiquadFilter();
    this.bbdAntiAliasB.type = 'lowpass';
    this.bbdAntiAliasB.frequency.value = 4650;
    this.bbdAntiAliasB.Q.value = 0.85;

    this.bbdFeedbackB = ctx.createGain();
    this.bbdFeedbackB.gain.value = 0.14;

    this.ensembleAirShelf.connect(this.bbdDelayB);
    this.bbdDelayB.connect(this.bbdAntiAliasB);
    this.bbdAntiAliasB.connect(this.bbdFeedbackB);
    this.bbdFeedbackB.connect(this.bbdDelayB);

    // Dual Rounded-Triangle LFO Network (Opposing primary sweep + slow asynchronous ensemble drift)
    const roundedWave = createRoundedTriangleWave(ctx);

    this.lfoPrimary = ctx.createOscillator();
    this.lfoPrimary.setPeriodicWave(roundedWave);

    this.lfoSecondary = ctx.createOscillator();
    this.lfoSecondary.type = 'sine';

    this.lfoDepthA = ctx.createGain();
    this.lfoDepthB = ctx.createGain();
    this.lfoSecDepthA = ctx.createGain();
    this.lfoSecDepthB = ctx.createGain();

    this.lfoPrimary.connect(this.lfoDepthA);
    this.lfoPrimary.connect(this.lfoDepthB);
    this.lfoSecondary.connect(this.lfoSecDepthA);
    this.lfoSecondary.connect(this.lfoSecDepthB);

    this.lfoDepthA.connect(this.bbdDelayA.delayTime);
    this.lfoSecDepthA.connect(this.bbdDelayA.delayTime);

    this.lfoDepthB.connect(this.bbdDelayB.delayTime);
    this.lfoSecDepthB.connect(this.bbdDelayB.delayTime);

    this.lfoPrimary.start();
    this.lfoSecondary.start();

    // 3. Stereo Ensemble Output Matrix (Sub-Bass Locked Mono + Dual-Voice Wide Ensemble)
    const drySumL = ctx.createGain();
    const drySumR = ctx.createGain();
    this.lp2.connect(drySumL);
    this.lp2.connect(drySumR);
    this.hp2.connect(drySumL);
    this.hp2.connect(drySumR);

    this.wetGainAL = ctx.createGain();
    this.wetGainAR = ctx.createGain();
    this.wetGainBL = ctx.createGain();
    this.wetGainBR = ctx.createGain();

    this.bbdAntiAliasA.connect(this.wetGainAL);
    this.bbdAntiAliasA.connect(this.wetGainAR);
    this.bbdAntiAliasB.connect(this.wetGainBL);
    this.bbdAntiAliasB.connect(this.wetGainBR);

    const outChannelL = ctx.createGain();
    const outChannelR = ctx.createGain();

    drySumL.connect(outChannelL);
    this.wetGainAL.connect(outChannelL);
    this.wetGainBL.connect(outChannelL);

    drySumR.connect(outChannelR);
    this.wetGainAR.connect(outChannelR);
    this.wetGainBR.connect(outChannelR);

    const merger = ctx.createChannelMerger(2);
    outChannelL.connect(merger, 0, 0);
    outChannelR.connect(merger, 0, 1);

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.86;
    merger.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    // Analysers for live scope inspection
    this.analyserL = ctx.createAnalyser();
    this.analyserL.fftSize = 1024;
    this.analyserL.smoothingTimeConstant = 0.78;

    this.analyserR = ctx.createAnalyser();
    this.analyserR.fftSize = 1024;
    this.analyserR.smoothingTimeConstant = 0.78;

    this.analyserMono = ctx.createAnalyser();
    this.analyserMono.fftSize = 2048;
    this.analyserMono.smoothingTimeConstant = 0.82;

    outChannelL.connect(this.analyserL);
    outChannelR.connect(this.analyserR);
    this.masterGain.connect(this.analyserMono);

    this.applyParams(this.currentParams);
    return ctx;
  }

  public updateParams(next: ChorusParams): void {
    this.currentParams = { ...next };
    if (this.ctx) {
      this.applyParams(next);
    }
  }

  private applyParams(p: ChorusParams): void {
    if (
      !this.ctx ||
      !this.lp1 ||
      !this.lp2 ||
      !this.hp1 ||
      !this.hp2 ||
      !this.lfoPrimary ||
      !this.lfoSecondary ||
      !this.lfoDepthA ||
      !this.lfoDepthB ||
      !this.lfoSecDepthA ||
      !this.lfoSecDepthB ||
      !this.bbdAntiAliasA ||
      !this.bbdAntiAliasB ||
      !this.bbdFeedbackA ||
      !this.bbdFeedbackB ||
      !this.wetGainAL ||
      !this.wetGainAR ||
      !this.wetGainBL ||
      !this.wetGainBR
    ) {
      return;
    }

    const now = this.ctx.currentTime;
    const smooth = 0.015;
    const isDimension = p.ensembleVoicing === 'dimension';

    // Update LR4 Low Filter crossover
    const fc = Math.max(LOW_FILTER_MIN_HZ, Math.min(LOW_FILTER_MAX_HZ, p.crossoverHz));
    this.lp1.frequency.setTargetAtTime(fc, now, smooth);
    this.lp2.frequency.setTargetAtTime(fc, now, smooth);
    this.hp1.frequency.setTargetAtTime(fc, now, smooth);
    this.hp2.frequency.setTargetAtTime(fc, now, smooth);

    // Dual LFO rates: Primary Boss sweep + Asynchronous Ensemble drift
    const hz = rateNormalizedToHz(p.rate);
    const secHz = isDimension ? hz * 0.618 + 0.14 : hz * 0.42 + 0.09;
    this.lfoPrimary.frequency.setTargetAtTime(hz, now, smooth);
    this.lfoSecondary.frequency.setTargetAtTime(secHz, now, smooth);

    // Dual-BBD Modulation Depth (opposing phase for lush liquid stereo spread)
    const depthSec = depthNormalizedToMs(p.depth) / 1000;
    const primaryExcursion = depthSec * (isDimension ? 0.72 : 0.85);
    const secondaryExcursion = depthSec * (isDimension ? 0.44 : 0.24);

    this.lfoDepthA.gain.setTargetAtTime(primaryExcursion, now, smooth);
    this.lfoDepthB.gain.setTargetAtTime(-primaryExcursion * 0.92, now, smooth);
    this.lfoSecDepthA.gain.setTargetAtTime(secondaryExcursion, now, smooth);
    this.lfoSecDepthB.gain.setTargetAtTime(secondaryExcursion * 0.85, now, smooth);

    // Subtle analog BBD internal feedback (lusher in Deep Dimension voicing)
    const fb = p.engaged ? (isDimension ? 0.24 : 0.13) : 0;
    this.bbdFeedbackA.gain.setTargetAtTime(fb, now, 0.02);
    this.bbdFeedbackB.gain.setTargetAtTime(fb, now, 0.02);

    // Clock-coupled reconstruction anti-aliasing LPF tracking
    const antiAliasA = (isDimension ? 5800 : 5400) - p.depth * 1450;
    const antiAliasB = (isDimension ? 5300 : 4950) - p.depth * 1350;
    this.bbdAntiAliasA.frequency.setTargetAtTime(antiAliasA, now, smooth);
    this.bbdAntiAliasB.frequency.setTargetAtTime(antiAliasB, now, smooth);

    // Clickless JFET buffered bypass & dual-voice stereo ensemble matrix
    const wetMaster = p.engaged ? p.effectLevel * 0.74 : 0;

    if (p.stereoMode === 'stereo') {
      // Wide Boss Chorus Ensemble stereo field:
      // Left: +Voice A + subtle cross-fed +Voice B
      // Right: -Voice B (inverted phase ensemble spread) + subtle cross-fed -Voice A
      const cross = isDimension ? 0.38 : 0.22;
      this.wetGainAL.gain.setTargetAtTime(wetMaster, now, 0.012);
      this.wetGainBL.gain.setTargetAtTime(wetMaster * cross, now, 0.012);

      this.wetGainBR.gain.setTargetAtTime(-wetMaster, now, 0.012);
      this.wetGainAR.gain.setTargetAtTime(-wetMaster * cross, now, 0.012);
    } else {
      // Output A (Mono) mode: Both BBD voices blend in-phase across L/R for lush mono ensemble
      const monoVoice = wetMaster * 0.62;
      this.wetGainAL.gain.setTargetAtTime(monoVoice, now, 0.012);
      this.wetGainBL.gain.setTargetAtTime(monoVoice, now, 0.012);
      this.wetGainAR.gain.setTargetAtTime(monoVoice, now, 0.012);
      this.wetGainBR.gain.setTargetAtTime(monoVoice, now, 0.012);
    }
  }

  /** Realistic Boss FET/rubber-treadle mechanical relay click sound FX */
  public playFootswitchClick(engaged: boolean): void {
    const ctx = this.ensureContext();
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime;

    // 1. Muted die-cast housing thump
    const thumpOsc = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thumpOsc.type = 'triangle';
    thumpOsc.frequency.setValueAtTime(engaged ? 225 : 175, now);
    thumpOsc.frequency.exponentialRampToValueAtTime(48, now + 0.026);

    thumpGain.gain.setValueAtTime(0.095, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    thumpOsc.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thumpOsc.start(now);
    thumpOsc.stop(now + 0.036);

    // 2. Crisp tactile micro-switch transient
    if (this.noiseBuffer) {
      const clickSrc = ctx.createBufferSource();
      clickSrc.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(engaged ? 2400 : 1850, now);
      bp.Q.value = 2.4;

      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(0.055, now);
      clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);

      clickSrc.connect(bp);
      bp.connect(clickGain);
      clickGain.connect(ctx.destination);
      clickSrc.start(now);
      clickSrc.stop(now + 0.018);
    }
  }

  public setPattern(pattern: BassPatternId): void {
    this.pattern = pattern;
    this.stepIndex = 0;
  }

  public start(): void {
    const ctx = this.ensureContext();
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.stepIndex = 0;
    this.nextNoteTime = ctx.currentTime + 0.04;

    const scheduleAhead = 0.14;
    const tick = () => {
      if (!this.isPlaying || !this.ctx) return;
      const meta = BASS_PATTERNS.find((m) => m.id === this.pattern) ?? BASS_PATTERNS[0];
      const stepDuration = 60 / meta.bpm / 2;
      const sequence = PATTERN_SEQUENCES[this.pattern];

      while (this.nextNoteTime < this.ctx.currentTime + scheduleAhead) {
        const note = sequence[this.stepIndex % sequence.length];
        if (note.freq > 0) {
          this.triggerBassNote(
            note.freq,
            this.nextNoteTime,
            note.durSteps * stepDuration,
            note.vel,
            Boolean(note.accent),
            Boolean(note.pop)
          );
        }
        const advanceSteps = this.pattern === 'drone' ? 8 : 1;
        this.nextNoteTime += stepDuration * advanceSteps;
        this.stepIndex = (this.stepIndex + 1) % sequence.length;
      }
      this.schedulerTimer = window.setTimeout(tick, 35);
    };
    tick();
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.schedulerTimer !== null) {
      window.clearTimeout(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  private triggerBassNote(
    freq: number,
    startTime: number,
    duration: number,
    velocity: number,
    accent: boolean,
    pop: boolean
  ): void {
    if (!this.ctx || !this.inputBus) return;
    const ctx = this.ctx;

    // Layer 1: Warm fundamental triangle/sine body
    const subOsc = ctx.createOscillator();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(freq, startTime);

    // Layer 2: Rich electric bass string harmonic sawtooth
    const harmOsc = ctx.createOscillator();
    harmOsc.type = 'sawtooth';
    harmOsc.frequency.setValueAtTime(freq, startTime);
    harmOsc.detune.setValueAtTime(pop ? 5 : 2, startTime);

    // Layer 3: Subtle octave-up string overtone (gives the Chorus Ensemble rich harmonics to shimmer)
    const overtoneOsc = ctx.createOscillator();
    overtoneOsc.type = 'triangle';
    overtoneOsc.frequency.setValueAtTime(freq * 2, startTime);

    const subGain = ctx.createGain();
    subGain.gain.value = pop ? 0.44 : 0.72;

    const harmGain = ctx.createGain();
    harmGain.gain.value = pop ? 0.56 : this.pattern === 'postpunk' ? 0.48 : 0.34;

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = pop ? 0.24 : 0.14;

    // String pluck / pick resonant low-pass filter envelope
    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'lowpass';
    bodyFilter.Q.value = pop ? 3.4 : accent ? 2.0 : 1.3;

    const peakCutoff = pop
      ? Math.min(4800, freq * 20)
      : this.pattern === 'postpunk'
        ? Math.min(3200, freq * 14)
        : Math.min(2100, freq * 10);
    const sustainCutoff = Math.max(290, freq * 4.1);

    bodyFilter.frequency.setValueAtTime(peakCutoff, startTime);
    bodyFilter.frequency.exponentialRampToValueAtTime(
      sustainCutoff,
      startTime + Math.min(0.26, duration * 0.65)
    );

    const ampEnv = ctx.createGain();
    const peakAmp = 0.5 * velocity;
    ampEnv.gain.setValueAtTime(0.0001, startTime);
    ampEnv.gain.linearRampToValueAtTime(peakAmp, startTime + (pop ? 0.004 : 0.009));
    ampEnv.gain.exponentialRampToValueAtTime(peakAmp * 0.58, startTime + Math.min(0.18, duration * 0.5));
    ampEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 0.09);

    subOsc.connect(subGain);
    harmOsc.connect(harmGain);
    overtoneOsc.connect(overtoneGain);

    subGain.connect(bodyFilter);
    harmGain.connect(bodyFilter);
    overtoneGain.connect(bodyFilter);
    bodyFilter.connect(ampEnv);
    ampEnv.connect(this.inputBus);

    // Subtle finger/pick transient click on accented or slapped notes
    if ((accent || pop || this.pattern === 'postpunk') && this.noiseBuffer) {
      const pluckSrc = ctx.createBufferSource();
      pluckSrc.buffer = this.noiseBuffer;
      const pluckFilter = ctx.createBiquadFilter();
      pluckFilter.type = 'bandpass';
      pluckFilter.frequency.setValueAtTime(pop ? 2900 : 1650, startTime);
      pluckFilter.Q.value = 1.6;

      const pluckGain = ctx.createGain();
      pluckGain.gain.setValueAtTime((pop ? 0.14 : 0.065) * velocity, startTime);
      pluckGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.022);

      pluckSrc.connect(pluckFilter);
      pluckFilter.connect(pluckGain);
      pluckGain.connect(this.inputBus);
      pluckSrc.start(startTime);
      pluckSrc.stop(startTime + 0.028);
    }

    subOsc.start(startTime);
    harmOsc.start(startTime);
    overtoneOsc.start(startTime);
    subOsc.stop(startTime + duration + 0.13);
    harmOsc.stop(startTime + duration + 0.13);
    overtoneOsc.stop(startTime + duration + 0.13);
  }

  public getTelemetry(
    timeL: Float32Array<ArrayBuffer>,
    timeR: Float32Array<ArrayBuffer>,
    freqBins: Uint8Array<ArrayBuffer>
  ): { active: boolean; sampleRate: number } {
    if (!this.ctx || !this.analyserL || !this.analyserR || !this.analyserMono) {
      return { active: false, sampleRate: 48000 };
    }
    this.analyserL.getFloatTimeDomainData(timeL);
    this.analyserR.getFloatTimeDomainData(timeR);
    this.analyserMono.getByteFrequencyData(freqBins);
    return { active: this.isPlaying, sampleRate: this.ctx.sampleRate };
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
