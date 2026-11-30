#pragma once

#include <juce_gui_basics/juce_gui_basics.h>
#include <cmath>

namespace lowtide::ui
{

/**
 * Custom vector LookAndFeel rendering Boss-style 24-flute ribbed obsidian knobs
 * with spun brushed-aluminum top caps, radial scale ticks, and engraved white pointers.
 */
class PedalLookAndFeel final : public juce::LookAndFeel_V4
{
public:
    void drawRotarySlider (juce::Graphics& g,
                           int x, int y, int width, int height,
                           float sliderPosProportional,
                           float rotaryStartAngle,
                           float rotaryEndAngle,
                           juce::Slider& slider) override
    {
        const auto bounds = juce::Rectangle<float> (
            static_cast<float> (x), static_cast<float> (y),
            static_cast<float> (width), static_cast<float> (height));

        const float cx = bounds.getCentreX();
        const float cy = bounds.getCentreY();
        const float outerR = juce::jmin (bounds.getWidth(), bounds.getHeight()) * 0.5f;
        const float knobR  = outerR * 0.68f;
        const float angle  = rotaryStartAngle + sliderPosProportional * (rotaryEndAngle - rotaryStartAngle);

        // 1. Calibrated Radial Scale Ticks (-135 deg .. +135 deg, 11 ticks)
        for (int i = 0; i <= 10; ++i)
        {
            const float norm = static_cast<float> (i) / 10.0f;
            const float tickAngle = rotaryStartAngle + norm * (rotaryEndAngle - rotaryStartAngle);
            const bool isMajor = (i == 0 || i == 5 || i == 10);
            const float rIn  = outerR * 0.81f;
            const float rOut = outerR * (isMajor ? 0.96f : 0.90f);

            const float sinA = std::sin (tickAngle);
            const float cosA = -std::cos (tickAngle);
            g.setColour (juce::Colour (0xFF0A2138).withAlpha (isMajor ? 0.88f : 0.52f));
            g.drawLine (cx + sinA * rIn, cy + cosA * rIn,
                        cx + sinA * rOut, cy + cosA * rOut,
                        isMajor ? 1.55f : 1.0f);
        }

        // 2. Focus / Hover Precision Ring
        if (slider.isMouseOverOrDragging() || slider.hasKeyboardFocus (false))
        {
            g.setColour (juce::Colours::white.withAlpha (0.85f));
            g.drawEllipse (cx - outerR * 0.98f, cy - outerR * 0.98f,
                           outerR * 1.96f, outerR * 1.96f, 1.3f);
        }

        // 3. Grounded Drop Shadow beneath Knob
        g.setColour (juce::Colour (0xFF071829).withAlpha (0.48f));
        g.fillEllipse (cx - knobR + 2.5f, cy - knobR + 5.5f, knobR * 2.0f, knobR * 2.0f);

        // 4. Base Contact Skirt Ring
        g.setColour (juce::Colour (0xFF0B0E14));
        g.fillEllipse (cx - knobR * 1.05f, cy - knobR * 1.05f, knobR * 2.10f, knobR * 2.10f);

        // 5. 24-Flute Knurled Obsidian Skirt
        {
            juce::ColourGradient skirtGrad (
                juce::Colour (0xFF3A414E), cx - knobR * 0.3f, cy - knobR * 0.35f,
                juce::Colour (0xFF0C0E12), cx + knobR * 0.8f, cy + knobR * 0.8f, true);
            g.setGradientFill (skirtGrad);
            g.fillEllipse (cx - knobR, cy - knobR, knobR * 2.0f, knobR * 2.0f);

            g.setColour (juce::Colour (0xFF64748B).withAlpha (0.42f));
            constexpr int kFlutes = 24;
            for (int i = 0; i < kFlutes; ++i)
            {
                const float fAngle = angle + (static_cast<float> (i) * juce::MathConstants<float>::twoPi / kFlutes);
                const float s = std::sin (fAngle);
                const float c = -std::cos (fAngle);
                g.drawLine (cx + s * (knobR * 0.74f), cy + c * (knobR * 0.74f),
                            cx + s * (knobR * 0.98f), cy + c * (knobR * 0.98f), 1.35f);
            }
        }

        // 6. Inner Machined Chamfer Ring
        const float chamferR = knobR * 0.73f;
        g.setColour (juce::Colour (0xFF12161E));
        g.fillEllipse (cx - chamferR, cy - chamferR, chamferR * 2.0f, chamferR * 2.0f);
        g.setColour (juce::Colour (0xFF334155));
        g.drawEllipse (cx - chamferR, cy - chamferR, chamferR * 2.0f, chamferR * 2.0f, 0.9f);

        // 7. Spun Brushed-Aluminum Top Cap
        const float capR = knobR * 0.63f;
        juce::ColourGradient capGrad (
            juce::Colour (0xFFF8FAFC), cx - capR * 0.35f, cy - capR * 0.35f,
            juce::Colour (0xFF4C6075), cx + capR * 0.75f, cy + capR * 0.75f, true);
        capGrad.addColour (0.40, juce::Colour (0xFFD6E4F0));
        capGrad.addColour (0.72, juce::Colour (0xFF8FA3B8));
        g.setGradientFill (capGrad);
        g.fillEllipse (cx - capR, cy - capR, capR * 2.0f, capR * 2.0f);

        g.setColour (juce::Colour (0xFFF1F5F9).withAlpha (0.72f));
        g.drawEllipse (cx - capR, cy - capR, capR * 2.0f, capR * 2.0f, 0.85f);

        // Subtle spun-lathe concentric grooves
        g.setColour (juce::Colour (0xFF64748B).withAlpha (0.24f));
        g.drawEllipse (cx - capR * 0.68f, cy - capR * 0.68f, capR * 1.36f, capR * 1.36f, 0.6f);
        g.drawEllipse (cx - capR * 0.38f, cy - capR * 0.38f, capR * 0.76f, capR * 0.76f, 0.6f);

        // 8. Signature Engraved White Pointer Line
        const float sinP = std::sin (angle);
        const float cosP = -std::cos (angle);
        const float pIn  = knobR * 0.22f;
        const float pOut = knobR * 0.94f;

        g.setColour (juce::Colours::white);
        g.drawLine (cx + sinP * pIn, cy + cosP * pIn,
                    cx + sinP * pOut, cy + cosP * pOut,
                    juce::jmax (2.2f, knobR * 0.11f));
    }
};

} // namespace lowtide::ui
