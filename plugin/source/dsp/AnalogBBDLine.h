#pragma once

#include "LR4Crossover.h"
#include <vector>
#include <cmath>
#include <algorithm>
#include <cstdint>

namespace lowtide::dsp
{

/**
 * 64-bit MN3007-inspired Analog Bucket-Brigade Device (BBD) Delay Line:
 * - Power-of-2 ring buffer pre-allocated in prepare() (0 allocations in audio callback)
 * - 4-point 3rd-order Hermite polynomial fractional delay interpolation
 * - Clock-coupled TPT Butterworth reconstruction low-pass filter
 * - Soft-saturated internal analog feedback path
 */
class AnalogBBDLine64
{
public:
    void prepare (double sampleRate, double maxDelayMs = 60.0)
    {
        sampleRate_ = std::max (8000.0, sampleRate);
        const size_t minSamples = static_cast<size_t> (std::ceil (sampleRate_ * (maxDelayMs * 0.001))) + 16;

        size_t size = 64;
        while (size < minSamples)
            size <<= 1;

        buffer_.assign (size, 0.0);
        mask_ = size - 1;
        writeIndex_ = 0;
        lastFilteredOut_ = 0.0;

        antiAliasFilter_.prepare (sampleRate_);
        antiAliasFilter_.setParameters (5100.0, 0.82);
    }

    void reset() noexcept
    {
        std::fill (buffer_.begin(), buffer_.end(), 0.0);
        writeIndex_ = 0;
        lastFilteredOut_ = 0.0;
        antiAliasFilter_.reset();
    }

    inline void setReconstructionFilter (double cutoffHz, double q) noexcept
    {
        antiAliasFilter_.setParameters (cutoffHz, q);
    }

    inline double processSample (double input, double delayMs, double feedback) noexcept
    {
        // Subtle BBD internal feedback with soft ceiling to keep loop unconditionally stable
        const double fbSample = std::tanh (lastFilteredOut_ * 0.92) * feedback;
        buffer_[writeIndex_] = input + fbSample;

        // Clamp fractional delay safely inside buffer bounds
        const double maxDelaySamples = static_cast<double> (mask_ - 4);
        const double delaySamples = std::clamp (delayMs * 0.001 * sampleRate_, 2.0, maxDelaySamples);

        const double readPos = static_cast<double> (writeIndex_) - delaySamples;
        const auto iRead = static_cast<int64_t> (std::floor (readPos));
        const double frac = readPos - static_cast<double> (iRead);

        const size_t idx0 = static_cast<size_t> (iRead - 1) & mask_;
        const size_t idx1 = static_cast<size_t> (iRead)     & mask_;
        const size_t idx2 = static_cast<size_t> (iRead + 1) & mask_;
        const size_t idx3 = static_cast<size_t> (iRead + 2) & mask_;

        const double y0 = buffer_[idx0];
        const double y1 = buffer_[idx1];
        const double y2 = buffer_[idx2];
        const double y3 = buffer_[idx3];

        // 4-point, 3rd-order Hermite polynomial interpolation
        const double c0 = y1;
        const double c1 = 0.5 * (y2 - y0);
        const double c2 = y0 - 2.5 * y1 + 2.0 * y2 - 0.5 * y3;
        const double c3 = 0.5 * (y3 - y0) + 1.5 * (y1 - y2);
        const double delayed = ((c3 * frac + c2) * frac + c1) * frac + c0;

        writeIndex_ = (writeIndex_ + 1) & mask_;

        // Clock-coupled reconstruction anti-aliasing LPF
        lastFilteredOut_ = antiAliasFilter_.processLowPass (delayed);
        return lastFilteredOut_;
    }

private:
    std::vector<double> buffer_;
    size_t mask_ = 0;
    size_t writeIndex_ = 0;
    double sampleRate_ = 48000.0;
    double lastFilteredOut_ = 0.0;
    TptSvf64 antiAliasFilter_;
};

} // namespace lowtide::dsp
