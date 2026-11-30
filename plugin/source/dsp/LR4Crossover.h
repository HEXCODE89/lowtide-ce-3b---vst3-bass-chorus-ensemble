#pragma once

#include <cmath>
#include <algorithm>

namespace lowtide::dsp
{

/**
 * 64-bit Topology-Preserving Transform (TPT) 2nd-order State Variable Filter.
 * Used as the building block for phase-coherent Linkwitz-Riley 4th-order (LR4)
 * crossovers and clock-coupled BBD reconstruction low-pass filters.
 */
class TptSvf64
{
public:
    void prepare (double sampleRate) noexcept
    {
        sampleRate_ = std::max (8000.0, sampleRate);
        reset();
        updateCoefficients (cutoffHz_, q_);
    }

    void reset() noexcept
    {
        ic1eq_ = 0.0;
        ic2eq_ = 0.0;
    }

    void setParameters (double cutoffHz, double q) noexcept
    {
        cutoffHz_ = std::clamp (cutoffHz, 15.0, sampleRate_ * 0.45);
        q_ = std::max (0.1, q);
        updateCoefficients (cutoffHz_, q_);
    }

    inline double processLowPass (double v0) noexcept
    {
        const double v3 = v0 - ic2eq_;
        const double v1 = a1_ * ic1eq_ + a2_ * v3;
        const double v2 = ic2eq_ + a2_ * ic1eq_ + a3_ * v3;
        ic1eq_ = 2.0 * v1 - ic1eq_;
        ic2eq_ = 2.0 * v2 - ic2eq_;
        return v2;
    }

    inline double processHighPass (double v0) noexcept
    {
        const double v3 = v0 - ic2eq_;
        const double v1 = a1_ * ic1eq_ + a2_ * v3;
        const double v2 = ic2eq_ + a2_ * ic1eq_ + a3_ * v3;
        ic1eq_ = 2.0 * v1 - ic1eq_;
        ic2eq_ = 2.0 * v2 - ic2eq_;
        return v0 - k_ * v1 - v2;
    }

private:
    void updateCoefficients (double fc, double q) noexcept
    {
        constexpr double kPi = 3.14159265358979323846;
        const double g = std::tan (kPi * fc / sampleRate_);
        k_ = 1.0 / q;
        a1_ = 1.0 / (1.0 + g * (g + k_));
        a2_ = g * a1_;
        a3_ = g * a2_;
    }

    double sampleRate_ = 48000.0;
    double cutoffHz_ = 120.0;
    double q_ = 0.7071067811865475; // 1/sqrt(2) Butterworth
    double k_ = 1.4142135623730951;
    double a1_ = 0.0, a2_ = 0.0, a3_ = 0.0;
    double ic1eq_ = 0.0, ic2eq_ = 0.0;
};

/**
 * 64-bit Linkwitz-Riley 4th-Order (24 dB/oct) Crossover.
 * Cascades two 2nd-order Butterworth TPT SVFs per band.
 * Low + High sum to a flat 0.00 dB all-pass magnitude response with 0 deg relative phase.
 */
class LR4Crossover64
{
public:
    static constexpr double kButterworthQ = 0.7071067811865475244;

    void prepare (double sampleRate) noexcept
    {
        lp1_.prepare (sampleRate);
        lp2_.prepare (sampleRate);
        hp1_.prepare (sampleRate);
        hp2_.prepare (sampleRate);
        setCutoff (120.0);
    }

    void reset() noexcept
    {
        lp1_.reset();
        lp2_.reset();
        hp1_.reset();
        hp2_.reset();
    }

    void setCutoff (double fc) noexcept
    {
        lp1_.setParameters (fc, kButterworthQ);
        lp2_.setParameters (fc, kButterworthQ);
        hp1_.setParameters (fc, kButterworthQ);
        hp2_.setParameters (fc, kButterworthQ);
    }

    inline void processSample (double input, double& lowOut, double& highOut) noexcept
    {
        lowOut  = lp2_.processLowPass (lp1_.processLowPass (input));
        highOut = hp2_.processHighPass (hp1_.processHighPass (input));
    }

private:
    TptSvf64 lp1_, lp2_;
    TptSvf64 hp1_, hp2_;
};

/**
 * 64-bit High-Shelf Biquad Filter for the signature CE-3B pre-BBD ensemble air shelf (+2.4 dB @ 1850 Hz).
 */
class HighShelfBiquad64
{
public:
    void prepare (double sampleRate, double freqHz, double gainDb, double slope = 0.7071067811865475) noexcept
    {
        constexpr double kPi = 3.14159265358979323846;
        const double sr = std::max (8000.0, sampleRate);
        const double fc = std::clamp (freqHz, 20.0, sr * 0.45);
        const double A = std::pow (10.0, gainDb / 40.0);
        const double w0 = 2.0 * kPi * fc / sr;
        const double cosW0 = std::cos (w0);
        const double sinW0 = std::sin (w0);
        const double alpha = sinW0 / (2.0 * slope);
        const double twoSqrtAAlpha = 2.0 * std::sqrt (A) * alpha;

        const double a0 = (A + 1.0) - (A - 1.0) * cosW0 + twoSqrtAAlpha;
        b0_ = (A * ((A + 1.0) + (A - 1.0) * cosW0 + twoSqrtAAlpha)) / a0;
        b1_ = (-2.0 * A * ((A - 1.0) + (A + 1.0) * cosW0)) / a0;
        b2_ = (A * ((A + 1.0) + (A - 1.0) * cosW0 - twoSqrtAAlpha)) / a0;
        a1_ = (2.0 * ((A - 1.0) - (A + 1.0) * cosW0)) / a0;
        a2_ = ((A + 1.0) - (A - 1.0) * cosW0 - twoSqrtAAlpha) / a0;

        reset();
    }

    void reset() noexcept
    {
        z1_ = 0.0;
        z2_ = 0.0;
    }

    inline double processSample (double x) noexcept
    {
        const double y = b0_ * x + z1_;
        z1_ = b1_ * x - a1_ * y + z2_;
        z2_ = b2_ * x - a2_ * y;
        return y;
    }

private:
    double b0_ = 1.0, b1_ = 0.0, b2_ = 0.0;
    double a1_ = 0.0, a2_ = 0.0;
    double z1_ = 0.0, z2_ = 0.0;
};

} // namespace lowtide::dsp
