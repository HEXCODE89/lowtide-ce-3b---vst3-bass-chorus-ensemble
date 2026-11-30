#include "PluginEditor.h"
#include "../Parameters.h"

LowTideCE3BEditor::LowTideCE3BEditor (LowTideCE3BProcessor& p)
    : AudioProcessorEditor (&p), processor_ (p)
{
    setLookAndFeel (&lookAndFeel_);

    // Resizable HiDPI window maintaining authentic 380:618 Boss compact stompbox aspect ratio
    setResizable (true, true);
    getConstrainer()->setFixedAspectRatio (static_cast<double> (kBaseWidth) / static_cast<double> (kBaseHeight));
    setResizeLimits (304, 494, 760, 1236);
    setSize (kBaseWidth, kBaseHeight);
    setWantsKeyboardFocus (true);

    auto& apvts = processor_.getAPVTS();

    auto setupKnob = [this] (lowtide::ui::PedalKnob& knob)
    {
        knob.setLookAndFeel (&lookAndFeel_);
        knob.onInspect = [this] (const juce::String& text)
        {
            if (inspectReadout_ != text)
            {
                inspectReadout_ = text;
                repaint();
            }
        };
        addAndMakeVisible (knob);
    };

    setupKnob (effectLevelKnob_);
    setupKnob (lowFilterKnob_);
    setupKnob (rateKnob_);
    setupKnob (depthKnob_);

    effectLevelAtt_ = std::make_unique<juce::AudioProcessorValueTreeState::SliderAttachment> (
        apvts, lowtide::ParamIDs::effectLevel, effectLevelKnob_);
    lowFilterAtt_ = std::make_unique<juce::AudioProcessorValueTreeState::SliderAttachment> (
        apvts, lowtide::ParamIDs::lowFilter, lowFilterKnob_);
    rateAtt_ = std::make_unique<juce::AudioProcessorValueTreeState::SliderAttachment> (
        apvts, lowtide::ParamIDs::rate, rateKnob_);
    depthAtt_ = std::make_unique<juce::AudioProcessorValueTreeState::SliderAttachment> (
        apvts, lowtide::ParamIDs::depth, depthKnob_);

    // Hinged Footswitch Treadle
    footswitch_.onToggle = [this] { toggleBypassParam(); };
    addAndMakeVisible (footswitch_);

    // Transparent interactive overlay buttons for Output B (Stereo/Mono) & Ensemble Voicing
    auto setupInvisibleButton = [this] (juce::TextButton& btn, std::function<void()> onClick)
    {
        btn.setAlpha (0.0f);
        btn.setMouseCursor (juce::MouseCursor::PointingHandCursor);
        btn.onClick = std::move (onClick);
        addAndMakeVisible (btn);
    };

    setupInvisibleButton (stereoToggleBtn_,  [this] { toggleStereoModeParam(); });
    setupInvisibleButton (voicingToggleBtn_, [this] { toggleVoicingParam(); });

    startTimerHz (30);
    timerCallback();
}

LowTideCE3BEditor::~LowTideCE3BEditor()
{
    stopTimer();
    effectLevelKnob_.setLookAndFeel (nullptr);
    lowFilterKnob_.setLookAndFeel (nullptr);
    rateKnob_.setLookAndFeel (nullptr);
    depthKnob_.setLookAndFeel (nullptr);
    setLookAndFeel (nullptr);
}

void LowTideCE3BEditor::toggleBypassParam()
{
    if (auto* param = processor_.getAPVTS().getParameter (lowtide::ParamIDs::bypass))
    {
        const bool isBypassed = (param->getValue() >= 0.5f);
        param->beginChangeGesture();
        param->setValueNotifyingHost (isBypassed ? 0.0f : 1.0f);
        param->endChangeGesture();
    }
}

void LowTideCE3BEditor::toggleStereoModeParam()
{
    if (auto* param = processor_.getAPVTS().getParameter (lowtide::ParamIDs::stereoMode))
    {
        const bool isMono = (param->getValue() >= 0.5f);
        param->beginChangeGesture();
        param->setValueNotifyingHost (isMono ? 0.0f : 1.0f);
        param->endChangeGesture();
    }
}

void LowTideCE3BEditor::toggleVoicingParam()
{
    if (auto* param = processor_.getAPVTS().getParameter (lowtide::ParamIDs::voicing))
    {
        const bool isDim = (param->getValue() >= 0.5f);
        param->beginChangeGesture();
        param->setValueNotifyingHost (isDim ? 0.0f : 1.0f);
        param->endChangeGesture();
    }
}

bool LowTideCE3BEditor::keyPressed (const juce::KeyPress& key)
{
    if (key == juce::KeyPress::spaceKey)
    {
        toggleBypassParam();
        return true;
    }
    return false;
}

void LowTideCE3BEditor::timerCallback()
{
    auto& apvts = processor_.getAPVTS();
    const bool engaged   = (apvts.getRawParameterValue (lowtide::ParamIDs::bypass)->load() < 0.5f);
    const bool stereo    = (apvts.getRawParameterValue (lowtide::ParamIDs::stereoMode)->load() < 0.5f);
    const bool dimension = (apvts.getRawParameterValue (lowtide::ParamIDs::voicing)->load() >= 0.5f);

    const float lfo = processor_.getLfoPhaseValue();
    const float nextBreath = engaged ? (0.88f + 0.12f * lfo) : 0.0f;

    const bool stateChanged = (engaged != lastEngagedState_)
                           || (stereo != lastStereoState_)
                           || (dimension != lastDimensionState_)
                           || (std::abs (nextBreath - ledBreath_) > 0.008f);

    lastEngagedState_   = engaged;
    lastStereoState_    = stereo;
    lastDimensionState_ = dimension;
    ledBreath_          = nextBreath;

    footswitch_.setEngaged (engaged);

    if (stateChanged)
        repaint();
}

void LowTideCE3BEditor::resized()
{
    const float sx = static_cast<float> (getWidth())  / static_cast<float> (kBaseWidth);
    const float sy = static_cast<float> (getHeight()) / static_cast<float> (kBaseHeight);

    auto placeKnob = [sx, sy] (lowtide::ui::PedalKnob& knob, float cx, float cy)
    {
        const float size = 72.0f * juce::jmin (sx, sy);
        knob.setBounds (juce::roundToInt (cx * sx - size * 0.5f),
                        juce::roundToInt (cy * sy - size * 0.5f),
                        juce::roundToInt (size),
                        juce::roundToInt (size));
    };

    placeKnob (effectLevelKnob_, 79.0f,  112.0f);
    placeKnob (lowFilterKnob_,   153.0f, 112.0f);
    placeKnob (rateKnob_,        227.0f, 112.0f);
    placeKnob (depthKnob_,       301.0f, 112.0f);

    footswitch_.setBounds (juce::roundToInt (40.0f * sx),
                           juce::roundToInt (308.0f * sy),
                           juce::roundToInt (300.0f * sx),
                           juce::roundToInt (276.0f * sy));

    stereoToggleBtn_.setBounds (juce::roundToInt (48.0f * sx),
                                juce::roundToInt (266.0f * sy),
                                juce::roundToInt (102.0f * sx),
                                juce::roundToInt (30.0f * sy));

    voicingToggleBtn_.setBounds (juce::roundToInt (238.0f * sx),
                                 juce::roundToInt (266.0f * sy),
                                 juce::roundToInt (94.0f * sx),
                                 juce::roundToInt (30.0f * sy));
}

void LowTideCE3BEditor::paint (juce::Graphics& g)
{
    const auto bounds = getLocalBounds().toFloat();
    const float sx = bounds.getWidth()  / static_cast<float> (kBaseWidth);
    const float sy = bounds.getHeight() / static_cast<float> (kBaseHeight);

    // Dark studio backdrop behind the stompbox
    g.fillAll (juce::Colour (0xFF0B0D12));

    drawChassis (g, bounds, lastStereoState_);

    // Recessed CHECK LED in middle bridge
    drawCheckLed (g, { 190.0f * sx, 254.0f * sy }, 14.5f * juce::jmin (sx, sy), lastEngagedState_, ledBreath_);

    // Subtle live telemetry pill when hovering/dragging any knob
    if (inspectReadout_.isNotEmpty())
    {
        auto pill = juce::Rectangle<float> (108.0f * sx, 196.0f * sy, 164.0f * sx, 18.0f * sy);
        g.setColour (juce::Colour (0xFF091624).withAlpha (0.92f));
        g.fillRoundedRectangle (pill, 4.0f * sy);
        g.setColour (juce::Colour (0xFF7CC4EC).withAlpha (0.75f));
        g.drawRoundedRectangle (pill, 4.0f * sy, 1.0f);

        g.setColour (juce::Colour (0xFFE8F6FF));
        g.setFont (juce::FontOptions (10.5f * sy, juce::Font::bold));
        g.drawText (inspectReadout_, pill, juce::Justification::centred);
    }
}

void LowTideCE3BEditor::drawChassis (juce::Graphics& g, juce::Rectangle<float> bounds, bool stereoActive) const
{
    const float sx = bounds.getWidth()  / static_cast<float> (kBaseWidth);
    const float sy = bounds.getHeight() / static_cast<float> (kBaseHeight);
    auto r = [sx, sy] (float x, float y, float w, float h)
    {
        return juce::Rectangle<float> (x * sx, y * sy, w * sx, h * sy);
    };

    // 1. Top 9V DC Barrel Jack
    g.setColour (juce::Colour (0xFF181A1F));
    g.fillRoundedRectangle (r (171, 4, 38, 16), 3.0f * sy);
    g.setColour (juce::Colour (0xFF334155));
    g.drawRoundedRectangle (r (171, 4, 38, 16), 3.0f * sy, 1.0f);
    g.setColour (juce::Colour (0xFF0A0C10));
    g.fillRoundedRectangle (r (177, 7, 26, 6), 1.5f * sy);

    // 2. Side 1/4" Machined Nickel Jacks
    auto drawJack = [&] (float bx, float by, float bw, float bh, float sxJ, float syJ, float swJ, float shJ)
    {
        juce::ColourGradient nickel (
            juce::Colour (0xFFE2E8F0), bx * sx, by * sy,
            juce::Colour (0xFF1E293B), bx * sx, (by + bh) * sy, false);
        nickel.addColour (0.35, juce::Colour (0xFF94A3B8));
        nickel.addColour (0.58, juce::Colour (0xFFCBD5E1));
        g.setGradientFill (nickel);
        g.fillRoundedRectangle (r (bx, by, bw, bh), 2.0f * sy);
        g.fillRoundedRectangle (r (sxJ, syJ, swJ, shJ), 1.5f * sy);
        g.setColour (juce::Colour (0xFF0F172A));
        g.drawRoundedRectangle (r (bx, by, bw, bh), 2.0f * sy, 1.0f);
    };

    // Left Output A & Output B
    drawJack (11, 198, 16, 44, 4, 205, 8, 30);
    drawJack (11, 274, 16, 44, 4, 281, 8, 30);
    if (stereoActive)
    {
        g.setColour (juce::Colour (0xFF38BDF8).withAlpha (0.95f));
        g.fillRoundedRectangle (r (10, 278, 2.5f, 36), 1.0f * sy);
    }
    // Right Input Jack
    drawJack (353, 232, 16, 46, 368, 239, 8, 32);

    // 3. Main Die-Cast Light-Blue Aluminum Enclosure
    auto shell = r (26, 16, 328, 584);
    juce::ColourGradient chassisGrad (
        juce::Colour (0xFFA6DCFA), shell.getX(), shell.getY(),
        juce::Colour (0xFF357DB1), shell.getRight(), shell.getBottom(), false);
    chassisGrad.addColour (0.22, juce::Colour (0xFF7CC4EC));
    chassisGrad.addColour (0.64, juce::Colour (0xFF58A9DC));
    g.setGradientFill (chassisGrad);
    g.fillRoundedRectangle (shell, 20.0f * sy);

    juce::ColourGradient rimGrad (
        juce::Colour (0xFFE0F4FF).withAlpha (0.92f), shell.getX(), shell.getY(),
        juce::Colour (0xFF10324F).withAlpha (0.96f), shell.getX(), shell.getBottom(), false);
    g.setGradientFill (rimGrad);
    g.drawRoundedRectangle (shell, 20.0f * sy, 3.2f * sx);

    // Inner Bevel Specular Line
    g.setColour (juce::Colour (0xFFE0F2FE).withAlpha (0.45f));
    g.drawRoundedRectangle (r (33, 23, 314, 570), 15.0f * sy, 1.1f);

    // 4. Upper Sloped Recessed Control Deck
    auto deck = r (42, 34, 296, 160);
    juce::ColourGradient deckGrad (
        juce::Colour (0xFF3F88BC), deck.getX(), deck.getY(),
        juce::Colour (0xFF99D6F7), deck.getX(), deck.getBottom(), false);
    deckGrad.addColour (0.16, juce::Colour (0xFF63B2E2));
    deckGrad.addColour (0.86, juce::Colour (0xFF7DC6EE));
    g.setGradientFill (deckGrad);
    g.fillRoundedRectangle (deck, 11.0f * sy);
    g.setColour (juce::Colour (0xFF225B87));
    g.drawRoundedRectangle (deck, 11.0f * sy, 1.8f);

    // Top Silkscreen Header
    g.setColour (juce::Colour (0xFF0B2239).withAlpha (0.92f));
    g.setFont (juce::FontOptions (10.5f * sy, juce::Font::bold));
    g.drawText ("BASS CHORUS ENSEMBLE  |  CE-3B", r (42, 42, 296, 18), juce::Justification::centred);

    // Knob Silkscreen Legends
    g.setColour (juce::Colour (0xFF091D33));
    g.setFont (juce::FontOptions (9.6f * sy, juce::Font::bold));
    g.drawText ("E. LEVEL",   r (42,  163, 74, 16), juce::Justification::centred);
    g.drawText ("LOW FILTER", r (116, 163, 74, 16), juce::Justification::centred);
    g.drawText ("RATE",       r (190, 163, 74, 16), juce::Justification::centred);
    g.drawText ("DEPTH",      r (264, 163, 74, 16), juce::Justification::centred);

    // 5. Middle Bridge Deck
    auto bridge = r (42, 206, 296, 92);
    juce::ColourGradient bridgeGrad (
        juce::Colour (0xFF8BD0F5), bridge.getX(), bridge.getY(),
        juce::Colour (0xFF4692C6), bridge.getRight(), bridge.getBottom(), false);
    bridgeGrad.addColour (0.50, juce::Colour (0xFF68B6E4));
    g.setGradientFill (bridgeGrad);
    g.fillRoundedRectangle (bridge, 6.0f * sy);
    g.setColour (juce::Colour (0xFF2B6A99));
    g.drawRoundedRectangle (bridge, 6.0f * sy, 1.2f);

    // Left I/O Legends
    g.setColour (juce::Colour (0xFF091D33));
    g.setFont (juce::FontOptions (8.8f * sy, juce::Font::bold));
    g.drawText ("< OUTPUT A", r (52, 216, 96, 13), juce::Justification::centredLeft);
    g.setColour (juce::Colour (0xFF0C2A47).withAlpha (0.85f));
    g.setFont (juce::FontOptions (7.8f * sy, juce::Font::bold));
    g.drawText ("(MONO)", r (60, 228, 86, 11), juce::Justification::centredLeft);

    // Interactive Output B Stereo Toggle Legend
    g.setColour (juce::Colour (0xFF091D33).withAlpha (stereoActive ? 1.0f : 0.55f));
    g.setFont (juce::FontOptions (8.8f * sy, juce::Font::bold));
    g.drawText ("< OUTPUT B", r (52, 270, 96, 13), juce::Justification::centredLeft);
    g.setColour (juce::Colour (0xFF0C2A47).withAlpha (stereoActive ? 0.92f : 0.55f));
    g.setFont (juce::FontOptions (7.6f * sy, juce::Font::bold));
    g.drawText (stereoActive ? "(STEREO ON)" : "(MONO SUM)", r (60, 282, 92, 11), juce::Justification::centredLeft);

    // Right I/O Legend & Interactive Voicing Toggle
    g.setColour (juce::Colour (0xFF091D33));
    g.setFont (juce::FontOptions (8.8f * sy, juce::Font::bold));
    g.drawText ("INPUT <", r (238, 224, 90, 14), juce::Justification::centredRight);

    auto voicingPill = r (242, 271, 86, 20);
    g.setColour (juce::Colour (0xFF0B2239).withAlpha (lastDimensionState_ ? 0.88f : 0.16f));
    g.fillRoundedRectangle (voicingPill, 4.0f * sy);
    g.setColour (juce::Colour (0xFF091D33).withAlpha (0.65f));
    g.drawRoundedRectangle (voicingPill, 4.0f * sy, 1.0f);
    g.setColour (lastDimensionState_ ? juce::Colour (0xFFE0F4FF) : juce::Colour (0xFF091D33));
    g.setFont (juce::FontOptions (7.8f * sy, juce::Font::bold));
    g.drawText (lastDimensionState_ ? "DIMENSION" : "CLASSIC", voicingPill, juce::Justification::centred);

    // CHECK LED Label
    g.setColour (juce::Colour (0xFF091D33));
    g.setFont (juce::FontOptions (10.0f * sy, juce::Font::bold));
    g.drawText ("CHECK", r (145, 214, 90, 16), juce::Justification::centred);
}

void LowTideCE3BEditor::drawCheckLed (juce::Graphics& g,
                                      juce::Point<float> centre,
                                      float radius,
                                      bool engaged,
                                      float breath) const
{
    const float cx = centre.x;
    const float cy = centre.y;

    // Outer recessed dark-blue rim
    g.setColour (juce::Colour (0xFF183A57));
    g.fillEllipse (cx - radius, cy - radius, radius * 2.0f, radius * 2.0f);
    g.setColour (juce::Colour (0xFFCBEBFB).withAlpha (0.5f));
    g.drawEllipse (cx - radius, cy - radius, radius * 2.0f, radius * 2.0f, 1.0f);

    // Chrome Bezel
    const float bezelR = radius * 0.79f;
    juce::ColourGradient bezelGrad (
        juce::Colour (0xFFE2E8F0), cx, cy - bezelR,
        juce::Colour (0xFF1E293B), cx, cy + bezelR, false);
    g.setGradientFill (bezelGrad);
    g.fillEllipse (cx - bezelR, cy - bezelR, bezelR * 2.0f, bezelR * 2.0f);

    // Optical Bloom Halo when active
    if (engaged)
    {
        const float bloomR = radius * 2.35f;
        juce::ColourGradient bloom (
            juce::Colour (0xFFEF4444).withAlpha (0.85f * breath), cx, cy,
            juce::Colour (0xFFDC2626).withAlpha (0.0f), cx + bloomR, cy, true);
        bloom.addColour (0.42, juce::Colour (0xFFDC2626).withAlpha (0.34f * breath));
        g.setGradientFill (bloom);
        g.fillEllipse (cx - bloomR, cy - bloomR, bloomR * 2.0f, bloomR * 2.0f);
    }

    // Ruby Polycarbonate LED Dome
    const float domeR = radius * 0.56f;
    if (engaged)
    {
        juce::ColourGradient activeCore (
            juce::Colour (0xFFFFF1F2), cx - domeR * 0.25f, cy - domeR * 0.28f,
            juce::Colour (0xFF7F1D1D), cx + domeR * 0.75f, cy + domeR * 0.75f, true);
        activeCore.addColour (0.28, juce::Colour (0xFFFF5252));
        activeCore.addColour (0.62, juce::Colour (0xFFDC2626));
        g.setGradientFill (activeCore);
    }
    else
    {
        juce::ColourGradient offGlass (
            juce::Colour (0xFF7F1D1D), cx - domeR * 0.25f, cy - domeR * 0.25f,
            juce::Colour (0xFF1C0404), cx + domeR * 0.75f, cy + domeR * 0.75f, true);
        offGlass.addColour (0.48, juce::Colour (0xFF450A0A));
        g.setGradientFill (offGlass);
    }
    g.fillEllipse (cx - domeR, cy - domeR, domeR * 2.0f, domeR * 2.0f);

    // Overhead Specular Glass Glint
    g.setColour (juce::Colours::white.withAlpha (engaged ? 0.80f : 0.28f));
    g.fillEllipse (cx - domeR * 0.45f, cy - domeR * 0.48f, domeR * 0.55f, domeR * 0.36f);
}
