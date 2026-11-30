#include "dsp/BassChorusDSP.h"
#include <cmath>
#include <iostream>
#include <vector>
#include <cstdlib>

namespace
{

constexpr double kTwoPi = 6.28318530717958647692;

bool assertTrue (bool cond, const char* msg)
{
    if (! cond)
    {
        std::cerr << "[FAIL] " << msg << "\n";
        return false;
    }
    std::cout << "[PASS] " << msg << "\n";
    return true;
}

// QA-01: Sub-bass (< 120 Hz) must remain mono-coherent (> +0.98 correlation) with ~0 dB cancellation
bool testSubBassPhaseIntegrity()
{
    const double sr = 48000.0;
    lowtide::dsp::BassChorusDSP64 dsp;
    dsp.prepare (sr);

    lowtide::dsp::DSPParameters p;
    p.engaged = true;
    p.effectLevel = 0.85;
    p.lowFilterHz = 120.0;
    p.rateNorm = 0.55;
    p.depthNorm = 0.80;
    p.stereoMode = true;
    p.dimension = false;
    dsp.setParameters (p);

    const int settle = 24000;
    const int measure = 48000;
    double sumLL = 0.0, sumRR = 0.0, sumLR = 0.0;
    double sumMonoEnergy = 0.0, sumDryEnergy = 0.0;

    // 41.2 Hz E1 fundamental test tone
    for (int i = 0; i < settle + measure; ++i)
    {
        const double dry = 0.5 * std::sin (kTwoPi * 41.2 * static_cast<double> (i) / sr);
        double outL = 0.0, outR = 0.0;
        dsp.processStereoSample (dry, dry, outL, outR);

        if (i >= settle)
        {
            sumLL += outL * outL;
            sumRR += outR * outR;
            sumLR += outL * outR;
            const double mono = 0.5 * (outL + outR);
            sumMonoEnergy += mono * mono;
            sumDryEnergy  += dry * dry;
        }
    }

    const double corr = sumLR / std::sqrt (sumLL * sumRR + 1e-18);
    const double gainDb = 10.0 * std::log10 ((sumMonoEnergy + 1e-18) / (sumDryEnergy + 1e-18));

    std::cout << "  -> 41.2 Hz Sub-Bass Correlation: " << corr << ", Mono Sum Gain: " << gainDb << " dB\n";
    return assertTrue (corr > 0.99, "QA-01a: Sub-bass L/R correlation > 0.99")
        && assertTrue (std::abs (gainDb) < 0.25, "QA-01b: Sub-bass mono sum level within +/-0.25 dB");
}

// QA-02: Bypassed & E.Level=0 Null / Flat-Magnitude Check
bool testBypassAndDryCalibration()
{
    const double sr = 48000.0;
    lowtide::dsp::BassChorusDSP64 dsp;
    dsp.prepare (sr);

    // Part A: True buffered bypass must null cleanly against dry input
    lowtide::dsp::DSPParameters p;
    p.engaged = false;
    dsp.setParameters (p);

    double maxBypassResidual = 0.0;
    for (int i = 0; i < 48000; ++i)
    {
        const double x = 0.4 * std::sin (kTwoPi * 220.0 * static_cast<double> (i) / sr);
        double outL = 0.0, outR = 0.0;
        dsp.processStereoSample (x, x, outL, outR);
        if (i > 24000)
            maxBypassResidual = std::max (maxBypassResidual, std::max (std::abs (outL - x), std::abs (outR - x)));
    }

    // Part B: Engaged with E.Level = 0.0 must preserve flat 0 dB magnitude via LR4 crossover
    p.engaged = true;
    p.effectLevel = 0.0;
    p.lowFilterHz = 120.0;
    dsp.setParameters (p);

    double dryE = 0.0, outE = 0.0;
    for (int i = 0; i < 48000; ++i)
    {
        const double x = 0.3 * std::sin (kTwoPi * 120.0 * static_cast<double> (i) / sr);
        double outL = 0.0, outR = 0.0;
        dsp.processStereoSample (x, x, outL, outR);
        if (i > 24000)
        {
            dryE += x * x;
            outE += outL * outL;
        }
    }
    const double crossoverGainDb = 10.0 * std::log10 ((outE + 1e-18) / (dryE + 1e-18));
    std::cout << "  -> Bypass residual: " << maxBypassResidual << ", LR4 @120Hz gain: " << crossoverGainDb << " dB\n";

    return assertTrue (maxBypassResidual < 1e-6, "QA-02a: Buffered bypass residual < -120 dBFS")
        && assertTrue (std::abs (crossoverGainDb) < 0.05, "QA-02b: LR4 crossover sum at fc = 120 Hz within +/-0.05 dB");
}

// QA-03: Stereo widening produces decorrelated high-band spread and no NaNs under extreme automation
bool testStereoSpreadAndAutomationStability()
{
    const double sr = 48000.0;
    lowtide::dsp::BassChorusDSP64 dsp;
    dsp.prepare (sr);

    lowtide::dsp::DSPParameters p;
    p.engaged = true;
    p.effectLevel = 0.80;
    p.lowFilterHz = 120.0;
    p.rateNorm = 0.50;
    p.depthNorm = 0.75;
    p.stereoMode = true;
    p.dimension = true;
    dsp.setParameters (p);

    double diffEnergy = 0.0;
    double totalEnergy = 0.0;
    bool allFinite = true;

    // 440 Hz high-band harmonic + rapid square-wave automation toggles
    for (int i = 0; i < 48000; ++i)
    {
        if (i > 30000 && (i % 1024 == 0))
        {
            p.rateNorm  = ((i / 1024) % 2 == 0) ? 0.95 : 0.05;
            p.depthNorm = ((i / 1024) % 2 == 0) ? 1.00 : 0.00;
            p.lowFilterHz = ((i / 1024) % 2 == 0) ? 260.0 : 65.0;
            dsp.setParameters (p);
        }

        const double x = 0.4 * std::sin (kTwoPi * 440.0 * static_cast<double> (i) / sr);
        double outL = 0.0, outR = 0.0;
        dsp.processStereoSample (x, x, outL, outR);

        if (! std::isfinite (outL) || ! std::isfinite (outR) || std::abs (outL) > 4.0 || std::abs (outR) > 4.0)
            allFinite = false;

        if (i >= 10000 && i < 30000)
        {
            const double side = outL - outR;
            diffEnergy += side * side;
            totalEnergy += outL * outL + outR * outR;
        }
    }

    const double sideRatio = diffEnergy / (totalEnergy + 1e-18);
    std::cout << "  -> 440 Hz Stereo Side/Total Energy Ratio: " << sideRatio << "\n";

    return assertTrue (sideRatio > 0.15, "QA-03a: High-band Stereo A/B widening creates clear stereo spread")
        && assertTrue (allFinite, "QA-03b: Zero NaNs/Infs/explosions under extreme square-wave parameter automation");
}

} // namespace

int main()
{
    std::cout << "=== LowTide CE-3B 64-Bit DSP Verification Suite ===\n";
    bool ok = true;
    ok &= testSubBassPhaseIntegrity();
    ok &= testBypassAndDryCalibration();
    ok &= testStereoSpreadAndAutomationStability();

    if (! ok)
    {
        std::cerr << "\nOne or more DSP verification tests FAILED.\n";
        return EXIT_FAILURE;
    }

    std::cout << "\nAll DSP verification tests PASSED.\n";
    return EXIT_SUCCESS;
}
