#pragma once

#include <juce_audio_processors/juce_audio_processors.h>
#include "../PluginProcessor.h"
#include "PedalLookAndFeel.h"
#include "StompboxComponents.h"

class LowTideCE3BEditor final : public juce::AudioProcessorEditor,
                                private juce::Timer
{
public:
    explicit LowTideCE3BEditor (LowTideCE3BProcessor& processor);
    ~LowTideCE3BEditor() override;

    void paint (juce::Graphics& g) override;
    void resized() override;
    bool keyPressed (const juce::KeyPress& key) override;

private:
    void timerCallback() override;
    void toggleBypassParam();
    void toggleStereoModeParam();
    void toggleVoicingParam();

    void drawChassis (juce::Graphics& g, juce::Rectangle<float> bounds, bool stereoActive) const;
    void drawCheckLed (juce::Graphics& g, juce::Point<float> centre, float radius, bool engaged, float breath) const;

    LowTideCE3BProcessor& processor_;
    lowtide::ui::PedalLookAndFeel lookAndFeel_;

    lowtide::ui::PedalKnob effectLevelKnob_ { "E. LEVEL", 0.68 };
    lowtide::ui::PedalKnob lowFilterKnob_   { "LOW FILTER", 120.0 };
    lowtide::ui::PedalKnob rateKnob_        { "RATE", 0.46 };
    lowtide::ui::PedalKnob depthKnob_       { "DEPTH", 0.62 };

    std::unique_ptr<juce::AudioProcessorValueTreeState::SliderAttachment> effectLevelAtt_;
    std::unique_ptr<juce::AudioProcessorValueTreeState::SliderAttachment> lowFilterAtt_;
    std::unique_ptr<juce::AudioProcessorValueTreeState::SliderAttachment> rateAtt_;
    std::unique_ptr<juce::AudioProcessorValueTreeState::SliderAttachment> depthAtt_;

    lowtide::ui::FootswitchTreadle footswitch_;

    juce::TextButton stereoToggleBtn_;
    juce::TextButton voicingToggleBtn_;

    juce::String inspectReadout_;
    float ledBreath_ = 1.0f;
    bool lastEngagedState_ = true;
    bool lastStereoState_ = true;
    bool lastDimensionState_ = false;

    static constexpr int kBaseWidth  = 380;
    static constexpr int kBaseHeight = 618;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (LowTideCE3BEditor)
};
