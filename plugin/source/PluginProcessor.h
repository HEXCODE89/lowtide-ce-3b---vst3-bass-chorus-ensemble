#pragma once

#include <juce_audio_processors/juce_audio_processors.h>
#include "Parameters.h"
#include "dsp/BassChorusDSP.h"
#include <atomic>

class LowTideCE3BProcessor final : public juce::AudioProcessor
{
public:
    LowTideCE3BProcessor();
    ~LowTideCE3BProcessor() override = default;

    // AudioProcessor overrides
    void prepareToPlay (double sampleRate, int samplesPerBlock) override;
    void releaseResources() override;

    bool isBusesLayoutSupported (const BusesLayout& layouts) const override;

    bool supportsDoublePrecisionProcessing() const override { return true; }
    void processBlock (juce::AudioBuffer<float>&, juce::MidiBuffer&) override;
    void processBlock (juce::AudioBuffer<double>&, juce::MidiBuffer&) override;
    using juce::AudioProcessor::processBlockBypassed;

    juce::AudioProcessorEditor* createEditor() override;
    bool hasEditor() const override { return true; }

    const juce::String getName() const override { return JucePlugin_Name; }

    bool acceptsMidi() const override { return false; }
    bool producesMidi() const override { return false; }
    bool isMidiEffect() const override { return false; }
    double getTailLengthSeconds() const override { return 0.06; }

    // Factory Presets
    int getNumPrograms() override;
    int getCurrentProgram() override;
    void setCurrentProgram (int index) override;
    const juce::String getProgramName (int index) override;
    void changeProgramName (int index, const juce::String& newName) override;

    // State Persistence (REAPER .RPL / Undo / Session recall)
    void getStateInformation (juce::MemoryBlock& destData) override;
    void setStateInformation (const void* data, int sizeInBytes) override;

    // Bidirectional VST3 kIsBypass parameter for REAPER FX chain bypass sync
    juce::AudioProcessorParameter* getBypassParameter() const override;

    juce::AudioProcessorValueTreeState& getAPVTS() noexcept { return apvts_; }

    // Lock-free telemetry for UI CHECK LED breathing
    float getLfoPhaseValue() const noexcept { return lfoTelemetry_.load (std::memory_order_relaxed); }

private:
    template <typename SampleType>
    void processInternal (juce::AudioBuffer<SampleType>& buffer);

    void pullParametersFromAPVTS() noexcept;

    juce::AudioProcessorValueTreeState apvts_;
    lowtide::dsp::BassChorusDSP64 dsp_;

    std::atomic<float>* bypassParam_      = nullptr;
    std::atomic<float>* effectLevelParam_ = nullptr;
    std::atomic<float>* lowFilterParam_   = nullptr;
    std::atomic<float>* rateParam_        = nullptr;
    std::atomic<float>* depthParam_       = nullptr;
    std::atomic<float>* stereoModeParam_  = nullptr;
    std::atomic<float>* voicingParam_     = nullptr;

    std::atomic<float> lfoTelemetry_ { 0.0f };
    int currentProgramIndex_ = 0;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (LowTideCE3BProcessor)
};
