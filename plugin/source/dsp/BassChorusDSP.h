#pragma once

#include "LR4Crossover.h"
#include "RoundedTriangleLFO.h"
#include "AnalogBBDLine.h"
#include <cmath>
#include <algorithm>

namespace lowtide::dsp
{

/**
 * Simple lock-free exponential parameter smoother (zero allocations).
 */
class ExpSmoother64
{
public:
    void prepare (double sampleRate, double timeConstantSeconds, double initialValue) noexcept
    {
        const double sr = std::max (8000.0, sampleRate);
        coeff_ = 1.0 - std::exp (-1.0 / (std::max (0.0005, timeConstantSeconds) * sr));
        current_ = initialValue;
        target_ = initialValue;
    }

    void reset (double value) noexcept
    {
        current_ = value;
        target_ = value;
    }

    void setTarget (double target) noexcept { target_ = target; }

    inline double next() noexcept
    {
        current_ += coeff_ * (target_ - current_);
        return current_;
    }

    inline double current() const noexcept { return current_; }

private:
    double coeff_ = 0.01;
    double current_ = 0.0;
    double target_ = 0.0;
};

struct DSPParameters
{
    double effectLevel = 0.68;  // 0..1
    double lowFilterHz = 120.0; // 60..280 Hz
    double rateNorm    = 0.46;  // 0..1 -> 0.15..6.00 Hz
    double depthNorm   = 0.62;  // 0..1 -> +/- 0.40..5.20 ms
    bool   engaged     = true;  // true = active, false = buffered bypass
    bool   stereoMode  = true;  // true = Stereo A/B (Inv), false = Mono Sum
    bool   dimension   = false; // false = Classic CE-3B, true = Deep Dimension
};

/**
 * LowTide CE-3B — Complete 64-Bit Dual-Voice Analog BBD Bass Chorus Ensemble Engine.
 *
 * Architecture:
 *  1. Phase-coherent LR4 24 dB/oct Low Filter Crossover (sub-bass < fc stays untouched & locked mono)
 *  2. JFET/NE570 asymmetric analog warmth + pre-BBD glassy ensemble air shelf (+2.4 dB @ 1850 Hz)
 *  3. Dual MN3007 1024-stage BBD lines (Voice A: 7.2 ms nominal, Voice B: 11.6 ms nominal)
 *  4. Opposing Rounded-Triangle Primary LFO + Asynchronous Secondary Ensemble Drift LFO
 *  5. Clock-coupled reconstruction anti-aliasing LPFs tracking depth
 *  6. Hardware-accurate Stereo Output Matrix (Out A: +A + cross*B, Out B: -B - cross*A)
 *     or Mono Sum mode (in-phase dual ensemble)
 *  7. Clickless 10 ms buffered bypass crossfade & 0 samples latency
 */
class BassChorusDSP64
{
public:
    static constexpr double kVoiceANominalMs = 7.2;
    static constexpr double kVoiceBNominalMs = 11.6;
    static constexpr double kTanhNorm = 0.8809509665865456; // std::tanh(1.38)

    void prepare (double sampleRate)
    {
        sampleRate_ = std::max (8000.0, sampleRate);

        crossoverL_.prepare (sampleRate_);
        crossoverR_.prepare (sampleRate_);
        airShelf_.prepare (sampleRate_, 1850.0, 2.4, 0.7071067811865475);

        bbdVoiceA_.prepare (sampleRate_, 40.0);
        bbdVoiceB_.prepare (sampleRate_, 40.0);
        lfo_.prepare (sampleRate_);

        // Parameter smoothers (prevent zipper noise under REAPER square-wave automation)
        effectLevelSmooth_.prepare (sampleRate_, 0.012, params_.effectLevel);
        lowFilterSmooth_.prepare   (sampleRate_, 0.025, params_.lowFilterHz);
        rateSmooth_.prepare        (sampleRate_, 0.018, params_.rateNorm);
        depthSmooth_.prepare       (sampleRate_, 0.015, params_.depthNorm);
        bypassMixSmooth_.prepare   (sampleRate_, 0.010, params_.engaged ? 1.0 : 0.0);
        stereoMixSmooth_.prepare   (sampleRate_, 0.010, params_.stereoMode ? 1.0 : 0.0);
        dimensionSmooth_.prepare   (sampleRate_, 0.020, params_.dimension ? 1.0 : 0.0);

        lastCoeffUpdateCounter_ = 0;
        lastLfoPrimary_ = 0.0;
        applyCrossoverAndFilterCoeffs (params_.lowFilterHz, params_.depthNorm, params_.dimension ? 1.0 : 0.0);
    }

    void reset() noexcept
    {
        crossoverL_.reset();
        crossoverR_.reset();
        airShelf_.reset();
        bbdVoiceA_.reset();
        bbdVoiceB_.reset();
        lfo_.reset();
        lastLfoPrimary_ = 0.0;
    }

    void setParameters (const DSPParameters& p) noexcept
    {
        params_ = p;
        effectLevelSmooth_.setTarget (std::clamp (p.effectLevel, 0.0, 1.0));
        lowFilterSmooth_.setTarget   (std::clamp (p.lowFilterHz, 60.0, 280.0));
        rateSmooth_.setTarget        (std::clamp (p.rateNorm, 0.0, 1.0));
        depthSmooth_.setTarget       (std::clamp (p.depthNorm, 0.0, 1.0));
        bypassMixSmooth_.setTarget   (p.engaged ? 1.0 : 0.0);
        stereoMixSmooth_.setTarget   (p.stereoMode ? 1.0 : 0.0);
        dimensionSmooth_.setTarget   (p.dimension ? 1.0 : 0.0);
    }

    inline void processStereoSample (double inL, double inR, double& outL, double& outR) noexcept
    {
        const double eLevel = effectLevelSmooth_.next();
        const double fc     = lowFilterSmooth_.next();
        const double rateN  = rateSmooth_.next();
        const double depthN = depthSmooth_.next();
        const double active = bypassMixSmooth_.next();
        const double stereo = stereoMixSmooth_.next();
        const double dim    = dimensionSmooth_.next();

        // Update filter coefficients every 8 samples (imperceptible, saves trig calls)
        if ((lastCoeffUpdateCounter_++ & 7) == 0)
            applyCrossoverAndFilterCoeffs (fc, depthN, dim);

        // 1. LR4 Crossover on L and R; sub-bass (< fc) is summed to mono for rock-solid low-end phase coherence
        double lowL = 0.0, highL = 0.0;
        double lowR = 0.0, highR = 0.0;
        crossoverL_.processSample (inL, lowL, highL);
        crossoverR_.processSample (inR, lowR, highR);

        const double lowMono  = 0.5 * (lowL + lowR);
        const double highMono = 0.5 * (highL + highR);

        // 2. Pre-BBD Analog Compander & JFET Asymmetric Warmth + Glassy Air Shelf (High Band Only)
        const double asymmetric = highMono + 0.075 * highMono * highMono;
        const double driven = std::tanh (asymmetric * 1.38) / kTanhNorm;
        const double bbdIn = airShelf_.processSample (driven);

        // 3. Dual Ensemble LFO Network
        const double primaryHz = 0.15 * std::pow (40.0, rateN);
        const double secRatio  = 0.42 + dim * (0.618 - 0.42);
        const double secOffset = 0.09 + dim * (0.14 - 0.09);
        const double secondaryHz = primaryHz * secRatio + secOffset;

        double lfoPri = 0.0, lfoSec = 0.0;
        lfo_.advance (primaryHz, secondaryHz, lfoPri, lfoSec);
        lastLfoPrimary_ = lfoPri;

        // 4. Dual-BBD Modulation Depth & Voices A / B
        const double depthMs = 0.40 + depthN * 4.80;
        const double priScale = 0.85 + dim * (0.72 - 0.85);
        const double secScale = 0.24 + dim * (0.44 - 0.24);

        const double delayAMs = kVoiceANominalMs + lfoPri * (depthMs * priScale) + lfoSec * (depthMs * secScale);
        const double delayBMs = kVoiceBNominalMs - lfoPri * (depthMs * priScale * 0.92) + lfoSec * (depthMs * secScale * 0.85);

        const double fb = active * (0.13 + dim * (0.24 - 0.13));
        const double voiceA = bbdVoiceA_.processSample (bbdIn, delayAMs, fb);
        const double voiceB = bbdVoiceB_.processSample (bbdIn, delayBMs, fb);

        // 5. Stereo Ensemble Output Matrix (smoothly morphs between Mono Sum and Stereo A/B Inverted)
        const double wetMaster = active * eLevel * 0.74;
        const double cross = 0.22 + dim * (0.38 - 0.22);

        const double wetStereoL = wetMaster * (voiceA + cross * voiceB);
        const double wetStereoR = -wetMaster * (voiceB + cross * voiceA);
        const double wetMono    = (wetMaster * 0.62) * (voiceA + voiceB);

        const double wetL = wetMono + stereo * (wetStereoL - wetMono);
        const double wetR = wetMono + stereo * (wetStereoR - wetMono);

        // 6. Recombine Mono Sub-Bass + Dry High Band + Modulated Ensemble Wet
        // When eLevel == 0 or bypassed, drySumL/R = lowMono + highL/R (exact LR4 all-pass on mono signals).
        const double processedL = lowMono + highL + wetL;
        const double processedR = lowMono + highR + wetR;

        // Smooth buffered bypass crossfade so true bypass passes untouched dry input
        outL = inL + active * (processedL - inL);
        outR = inR + active * (processedR - inR);
    }

    inline double getLastLfoPrimary() const noexcept { return lastLfoPrimary_; }

private:
    void applyCrossoverAndFilterCoeffs (double fc, double depthN, double dim) noexcept
    {
        crossoverL_.setCutoff (fc);
        crossoverR_.setCutoff (fc);

        const double aaA = (5400.0 + dim * 400.0) - depthN * 1450.0;
        const double aaB = (4950.0 + dim * 350.0) - depthN * 1350.0;
        bbdVoiceA_.setReconstructionFilter (aaA, 0.82);
        bbdVoiceB_.setReconstructionFilter (aaB, 0.85);
    }

    double sampleRate_ = 48000.0;
    DSPParameters params_;

    LR4Crossover64 crossoverL_;
    LR4Crossover64 crossoverR_;
    HighShelfBiquad64 airShelf_;
    AnalogBBDLine64 bbdVoiceA_;
    AnalogBBDLine64 bbdVoiceB_;
    DualEnsembleLFO64 lfo_;

    ExpSmoother64 effectLevelSmooth_;
    ExpSmoother64 lowFilterSmooth_;
    ExpSmoother64 rateSmooth_;
    ExpSmoother64 depthSmooth_;
    ExpSmoother64 bypassMixSmooth_;
    ExpSmoother64 stereoMixSmooth_;
    ExpSmoother64 dimensionSmooth_;

    uint32_t lastCoeffUpdateCounter_ = 0;
    double lastLfoPrimary_ = 0.0;
};

} // namespace lowtide::dsp
