#pragma once

#include <juce_audio_processors/juce_audio_processors.h>
#include <cmath>
#include <array>

namespace lowtide
{

namespace ParamIDs
{
    inline constexpr const char* bypass      = "bypass";
    inline constexpr const char* effectLevel = "effect_level";
    inline constexpr const char* lowFilter   = "low_filter";
    inline constexpr const char* rate        = "rate";
    inline constexpr const char* depth       = "depth";
    inline constexpr const char* stereoMode  = "stereo_mode";
    inline constexpr const char* voicing     = "voicing";
}

inline constexpr double kLowFilterMinHz = 60.0;
inline constexpr double kLowFilterMaxHz = 280.0;
inline constexpr double kLowFilterDefaultHz = 120.0;

inline double rateNormalizedToHz (double norm) noexcept
{
    const double clamped = std::clamp (norm, 0.0, 1.0);
    return 0.15 * std::pow (40.0, clamped); // 0.15 Hz -> 6.00 Hz
}

inline double depthNormalizedToMs (double norm) noexcept
{
    const double clamped = std::clamp (norm, 0.0, 1.0);
    return 0.40 + clamped * 4.80; // +/- 0.40 ms to +/- 5.20 ms
}

inline double lowFilterNormalizedToHz (double norm) noexcept
{
    const double clamped = std::clamp (norm, 0.0, 1.0);
    return kLowFilterMinHz * std::pow (kLowFilterMaxHz / kLowFilterMinHz, clamped);
}

inline double lowFilterHzToNormalized (double hz) noexcept
{
    const double clamped = std::clamp (hz, kLowFilterMinHz, kLowFilterMaxHz);
    return std::log (clamped / kLowFilterMinHz) / std::log (kLowFilterMaxHz / kLowFilterMinHz);
}

inline juce::String formatEffectLevel (float norm, int)
{
    const int pct = juce::roundToInt (norm * 100.0f);
    if (norm <= 0.005f)
        return juce::String (pct) + "% (-inf dB)";
    const double db = 20.0 * std::log10 (static_cast<double> (norm));
    return juce::String (pct) + "% (" + juce::String (db, 1) + " dB)";
}

inline juce::String formatRate (float norm, int)
{
    return juce::String (rateNormalizedToHz (norm), 2) + " Hz";
}

inline juce::String formatDepth (float norm, int)
{
    const int pct = juce::roundToInt (norm * 100.0f);
    return juce::String (pct) + "% (+/-" + juce::String (depthNormalizedToMs (norm), 2) + " ms)";
}

inline juce::String formatLowFilter (float hz, int)
{
    return juce::String (juce::roundToInt (hz)) + " Hz";
}

struct FactoryPreset
{
    const char* name;
    float effectLevel;
    float lowFilterHz;
    float rate;
    float depth;
    int stereoMode; // 0 = Stereo A/B (Inv), 1 = Mono Sum
    int voicing;    // 0 = Classic CE-3B, 1 = Deep Dimension
};

inline constexpr std::array<FactoryPreset, 6> kFactoryPresets {{
    { "Classic CE-3B Ensemble", 0.68f, 120.0f, 0.46f, 0.62f, 0, 0 },
    { "80s Post-Punk Picked",   0.78f, 140.0f, 0.54f, 0.72f, 0, 0 },
    { "5-String Sub Anchor",    0.64f, 180.0f, 0.38f, 0.58f, 0, 0 },
    { "Deep Dimension Shimmer", 0.74f, 130.0f, 0.34f, 0.82f, 0, 1 },
    { "Fretless Liquid Sing",   0.82f, 110.0f, 0.28f, 0.76f, 0, 1 },
    { "Tight Mono Club Punch",  0.58f, 150.0f, 0.44f, 0.52f, 1, 0 }
}};

inline juce::AudioProcessorValueTreeState::ParameterLayout createParameterLayout()
{
    juce::AudioProcessorValueTreeState::ParameterLayout layout;

    // 0x0000: Bypass (exposed as kIsBypass via AudioProcessor::getBypassParameter())
    layout.add (std::make_unique<juce::AudioParameterBool> (
        juce::ParameterID { ParamIDs::bypass, 1 },
        "Bypass",
        false,
        juce::AudioParameterBoolAttributes().withStringFromValueFunction (
            [] (bool v, int) { return v ? "Bypassed" : "Engaged"; })));

    // 0x0001: E. Level (High-band wet ensemble mix)
    layout.add (std::make_unique<juce::AudioParameterFloat> (
        juce::ParameterID { ParamIDs::effectLevel, 1 },
        "E. Level",
        juce::NormalisableRange<float> (0.0f, 1.0f, 0.001f),
        0.68f,
        juce::AudioParameterFloatAttributes().withStringFromValueFunction (formatEffectLevel)));

    // 0x0002: Low Filter (LR4 Sub-Bass Crossover 60 Hz .. 280 Hz, logarithmic skew)
    juce::NormalisableRange<float> lowFilterRange (
        static_cast<float> (kLowFilterMinHz),
        static_cast<float> (kLowFilterMaxHz),
        0.1f);
    lowFilterRange.setSkewForCentre (static_cast<float> (std::sqrt (kLowFilterMinHz * kLowFilterMaxHz)));

    layout.add (std::make_unique<juce::AudioParameterFloat> (
        juce::ParameterID { ParamIDs::lowFilter, 1 },
        "Low Filter",
        lowFilterRange,
        static_cast<float> (kLowFilterDefaultHz),
        juce::AudioParameterFloatAttributes().withStringFromValueFunction (formatLowFilter)));

    // 0x0003: Rate (0.15 Hz .. 6.00 Hz exponential)
    layout.add (std::make_unique<juce::AudioParameterFloat> (
        juce::ParameterID { ParamIDs::rate, 1 },
        "Rate",
        juce::NormalisableRange<float> (0.0f, 1.0f, 0.001f),
        0.46f,
        juce::AudioParameterFloatAttributes().withStringFromValueFunction (formatRate)));

    // 0x0004: Depth (+/- 0.40 ms .. +/- 5.20 ms)
    layout.add (std::make_unique<juce::AudioParameterFloat> (
        juce::ParameterID { ParamIDs::depth, 1 },
        "Depth",
        juce::NormalisableRange<float> (0.0f, 1.0f, 0.001f),
        0.62f,
        juce::AudioParameterFloatAttributes().withStringFromValueFunction (formatDepth)));

    // 0x0005: Output Routing (Stereo A/B Inverted vs Mono Sum)
    layout.add (std::make_unique<juce::AudioParameterChoice> (
        juce::ParameterID { ParamIDs::stereoMode, 1 },
        "Output Routing",
        juce::StringArray { "Stereo A/B (Inv)", "Mono Sum" },
        0));

    // 0x0006: Ensemble Voicing (Classic CE-3B vs Deep Dimension)
    layout.add (std::make_unique<juce::AudioParameterChoice> (
        juce::ParameterID { ParamIDs::voicing, 1 },
        "Ensemble Voicing",
        juce::StringArray { "Classic CE-3B", "Deep Dimension" },
        0));

    return layout;
}

} // namespace lowtide
