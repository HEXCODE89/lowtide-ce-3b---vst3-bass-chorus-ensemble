#pragma once

#include <cmath>
#include <algorithm>

namespace lowtide::dsp
{

/**
 * Boss CE-series Dual Ensemble LFO Network:
 * - Primary LFO: Capacitor-rounded triangle wave synthesized via odd-harmonic Fourier series
 *   (matches RC-integrated analog triangle LFO without abrupt pitch-reversal kinks).
 * - Secondary LFO: Slow asynchronous sine wave providing organic chorus ensemble drift.
 */
class DualEnsembleLFO64
{
public:
    static constexpr double kTwoPi = 6.28318530717958647692;

    void prepare (double sampleRate) noexcept
    {
        invSampleRate_ = 1.0 / std::max (8000.0, sampleRate);
        reset();
    }

    void reset() noexcept
    {
        phasePrimary_ = 0.0;
        phaseSecondary_ = 0.27; // Slight initial phase offset for immediate stereo dimension
    }

    inline void advance (double primaryHz, double secondaryHz, double& primaryOut, double& secondaryOut) noexcept
    {
        phasePrimary_ += primaryHz * invSampleRate_;
        if (phasePrimary_ >= 1.0)
            phasePrimary_ -= 1.0;

        phaseSecondary_ += secondaryHz * invSampleRate_;
        if (phaseSecondary_ >= 1.0)
            phaseSecondary_ -= 1.0;

        const double p1 = phasePrimary_ * kTwoPi;

        // Capacitor-rounded triangle wave: odd harmonics 1, 3, 5, 7 with 1 / n^2.35 rolloff
        // Normalized to peak amplitude 1.0
        constexpr double c3 = -1.0 / 13.2195729855; // -1 / 3^2.35
        constexpr double c5 =  1.0 / 43.8689135870; // +1 / 5^2.35
        constexpr double c7 = -1.0 / 96.7689531420; // -1 / 7^2.35
        constexpr double normScale = 1.0 / (1.0 - c3 + c5 - c7); // At p1 = pi/2, sin(n*pi/2) alternates +1,-1,+1,-1

        primaryOut = (std::sin (p1)
                      + c3 * std::sin (3.0 * p1)
                      + c5 * std::sin (5.0 * p1)
                      + c7 * std::sin (7.0 * p1)) * normScale;

        secondaryOut = std::sin (phaseSecondary_ * kTwoPi);
    }

private:
    double invSampleRate_ = 1.0 / 48000.0;
    double phasePrimary_ = 0.0;
    double phaseSecondary_ = 0.27;
};

} // namespace lowtide::dsp
