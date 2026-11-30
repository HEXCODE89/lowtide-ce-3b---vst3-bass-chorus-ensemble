#pragma once

#include <juce_gui_basics/juce_gui_basics.h>
#include <functional>

namespace lowtide::ui
{

/**
 * Interactive Rotary Knob with hover/drag callback for crisp live telemetry readout.
 */
class PedalKnob final : public juce::Slider
{
public:
    PedalKnob (const juce::String& labelText, double defaultValue)
        : label_ (labelText)
    {
        setSliderStyle (juce::Slider::RotaryHorizontalVerticalDrag);
        setTextBoxStyle (juce::Slider::NoTextBox, false, 0, 0);
        setRotaryParameters (juce::degreesToRadians (-135.0f),
                             juce::degreesToRadians (135.0f),
                             true);
        setVelocityBasedMode (false);
        setMouseDragSensitivity (200);
        setDoubleClickReturnValue (true, defaultValue);
        setPopupDisplayEnabled (false, false, nullptr);
        setWantsKeyboardFocus (true);
    }

    std::function<void (const juce::String&)> onInspect;

    const juce::String& getPedalLabel() const noexcept { return label_; }

    void mouseEnter (const juce::MouseEvent& e) override
    {
        juce::Slider::mouseEnter (e);
        notifyInspect (true);
    }

    void mouseExit (const juce::MouseEvent& e) override
    {
        juce::Slider::mouseExit (e);
        if (! isMouseButtonDown())
            notifyInspect (false);
    }

    void mouseDrag (const juce::MouseEvent& e) override
    {
        // Shift engages 6x fine precision scaling
        setMouseDragSensitivity (e.mods.isShiftDown() ? 1200 : 200);
        juce::Slider::mouseDrag (e);
        notifyInspect (true);
    }

    void mouseUp (const juce::MouseEvent& e) override
    {
        juce::Slider::mouseUp (e);
        setMouseDragSensitivity (200);
        if (! isMouseOver())
            notifyInspect (false);
    }

    void valueChanged() override
    {
        juce::Slider::valueChanged();
        if (isMouseOverOrDragging())
            notifyInspect (true);
    }

private:
    void notifyInspect (bool active)
    {
        if (! onInspect)
            return;
        if (active)
            onInspect (label_ + "  " + getTextFromValue (getValue()));
        else
            onInspect ({});
    }

    juce::String label_;
};

/**
 * Interactive Spring-Loaded Hinged Rubber Foot Treadle.
 * Depresses physically on mouse down / Spacebar and toggles pedal bypass.
 */
class FootswitchTreadle final : public juce::Component
{
public:
    FootswitchTreadle()
    {
        setMouseCursor (juce::MouseCursor::PointingHandCursor);
        setWantsKeyboardFocus (true);
    }

    std::function<void()> onToggle;

    void setEngaged (bool engaged)
    {
        if (engaged_ != engaged)
        {
            engaged_ = engaged;
            repaint();
        }
    }

    void mouseDown (const juce::MouseEvent&) override
    {
        pressed_ = true;
        repaint();
    }

    void mouseUp (const juce::MouseEvent& e) override
    {
        const bool wasPressed = pressed_;
        pressed_ = false;
        repaint();

        if (wasPressed && getLocalBounds().contains (e.getPosition()) && onToggle)
            onToggle();
    }

    void mouseExit (const juce::MouseEvent&) override
    {
        if (pressed_)
        {
            pressed_ = false;
            repaint();
        }
    }

    bool keyPressed (const juce::KeyPress& key) override
    {
        if (key == juce::KeyPress::spaceKey || key == juce::KeyPress::returnKey)
        {
            if (onToggle)
                onToggle();
            return true;
        }
        return false;
    }

    void paint (juce::Graphics& g) override
    {
        const auto area = getLocalBounds().toFloat();
        const float w = area.getWidth();
        const float h = area.getHeight();
        const float pressOffset = pressed_ ? (h * 0.012f) : 0.0f;

        // 1. Recessed Hinge Well
        g.setColour (juce::Colour (0xFF184266));
        g.fillRoundedRectangle (area, h * 0.05f);

        // 2. Drop shadow under hinged treadle plate
        auto plate = area.reduced (w * 0.015f, h * 0.015f).translated (0.0f, pressOffset);
        g.setColour (juce::Colour (0xFF061421).withAlpha (pressed_ ? 0.55f : 0.72f));
        g.fillRoundedRectangle (plate.translated (0.0f, pressed_ ? 2.0f : 6.0f), h * 0.045f);

        // 3. Cast Light-Blue Treadle Frame
        juce::ColourGradient lipGrad (
            juce::Colour (0xFF8ACFF5), plate.getX(), plate.getY(),
            juce::Colour (0xFF2F72A5), plate.getX(), plate.getBottom(), false);
        lipGrad.addColour (0.48, juce::Colour (0xFF5DACE0));
        g.setGradientFill (lipGrad);
        g.fillRoundedRectangle (plate, h * 0.044f);

        g.setColour (juce::Colour (0xFFC4E8FC).withAlpha (0.62f));
        g.drawRoundedRectangle (plate, h * 0.044f, 1.4f);

        // 4. Vulcanized Ribbed Rubber Treadle Pad
        auto pad = plate.withTrimmedLeft (w * 0.032f)
                        .withTrimmedRight (w * 0.032f)
                        .withTrimmedTop (h * 0.035f)
                        .withTrimmedBottom (h * 0.175f);

        juce::ColourGradient padGrad (
            juce::Colour (0xFF262A33), pad.getX(), pad.getY(),
            juce::Colour (0xFF0F1116), pad.getX(), pad.getBottom(), false);
        padGrad.addColour (0.18, juce::Colour (0xFF1B1F26));
        padGrad.addColour (0.85, juce::Colour (0xFF14171D));
        g.setGradientFill (padGrad);
        g.fillRoundedRectangle (pad, h * 0.032f);

        g.setColour (juce::Colour (0xFF090C11));
        g.drawRoundedRectangle (pad, h * 0.032f, 1.8f);

        // Upper & Lower Rubber Traction Grooves
        g.setColour (juce::Colour (0xFF2E3542));
        for (int i = 0; i < 5; ++i)
        {
            const float yTop = pad.getY() + pad.getHeight() * (0.065f + i * 0.037f);
            g.drawLine (pad.getX() + pad.getWidth() * 0.045f, yTop,
                        pad.getRight() - pad.getWidth() * 0.045f, yTop, 1.8f);

            const float yBot = pad.getY() + pad.getHeight() * (0.785f + i * 0.037f);
            g.drawLine (pad.getX() + pad.getWidth() * 0.045f, yBot,
                        pad.getRight() - pad.getWidth() * 0.045f, yBot, 1.8f);
        }

        // 5. Central Recessed Rubber Nameplate
        auto nameplate = juce::Rectangle<float> (
            pad.getX() + pad.getWidth() * 0.05f,
            pad.getY() + pad.getHeight() * 0.29f,
            pad.getWidth() * 0.90f,
            pad.getHeight() * 0.42f);

        g.setColour (juce::Colour (0xFF12161E));
        g.fillRoundedRectangle (nameplate, 5.0f);
        g.setColour (juce::Colour (0xFF2C3544));
        g.drawRoundedRectangle (nameplate, 5.0f, 1.2f);

        g.setColour (juce::Colour (0xFFE8F6FF));
        g.setFont (juce::FontOptions (nameplate.getHeight() * 0.28f, juce::Font::bold));
        g.drawText ("Chorus Ensemble",
                    nameplate.withTrimmedBottom (nameplate.getHeight() * 0.44f),
                    juce::Justification::centredBottom);

        const float divY = nameplate.getY() + nameplate.getHeight() * 0.56f;
        g.setColour (juce::Colour (0xFF62B7E8).withAlpha (0.72f));
        g.drawLine (nameplate.getX() + nameplate.getWidth() * 0.09f, divY,
                    nameplate.getRight() - nameplate.getWidth() * 0.09f, divY, 1.3f);

        g.setColour (juce::Colour (0xFF8DD0F5));
        g.setFont (juce::FontOptions (nameplate.getHeight() * 0.135f, juce::Font::bold));
        g.drawText ("LOWTIDE CE-3B  |  BASS",
                    nameplate.withTrimmedTop (nameplate.getHeight() * 0.60f),
                    juce::Justification::centredTop);

        // 6. Lower Cast Edge State Legend
        auto footerRect = juce::Rectangle<float> (
            plate.getX(), pad.getBottom() + 2.0f,
            plate.getWidth(), plate.getBottom() - pad.getBottom() - 2.0f);

        g.setColour (juce::Colour (0xFF0A223A).withAlpha (0.86f));
        g.setFont (juce::FontOptions (juce::jmax (8.5f, h * 0.032f), juce::Font::bold));
        g.drawText (engaged_ ? "ENSEMBLE ENGAGED - CLICK TO BYPASS"
                             : "BUFFERED BYPASS - CLICK TO ENGAGE",
                    footerRect.withTrimmedBottom (footerRect.getHeight() * 0.42f),
                    juce::Justification::centred);

        // 7. Signature Silver Knurled Thumbscrew
        const float screwW = w * 0.125f;
        const float screwH = h * 0.068f;
        auto screw = juce::Rectangle<float> (
            plate.getCentreX() - screwW * 0.5f,
            plate.getBottom() - screwH * 0.65f,
            screwW, screwH);

        juce::ColourGradient screwGrad (
            juce::Colour (0xFF475569), screw.getX(), screw.getY(),
            juce::Colour (0xFF334155), screw.getRight(), screw.getY(), false);
        screwGrad.addColour (0.25, juce::Colour (0xFFCBD5E1));
        screwGrad.addColour (0.48, juce::Colour (0xFFF8FAFC));
        screwGrad.addColour (0.76, juce::Colour (0xFF64748B));
        g.setGradientFill (screwGrad);
        g.fillRoundedRectangle (screw, 3.5f);
        g.setColour (juce::Colour (0xFF0F172A));
        g.drawRoundedRectangle (screw, 3.5f, 1.0f);

        g.setColour (juce::Colour (0xFF1E293B).withAlpha (0.48f));
        for (int i = 1; i <= 7; ++i)
        {
            const float kx = screw.getX() + screw.getWidth() * (static_cast<float> (i) / 8.0f);
            g.drawLine (kx, screw.getY() + 2.0f, kx, screw.getBottom() - 2.0f, 1.0f);
        }
    }

private:
    bool engaged_ = true;
    bool pressed_ = false;
};

} // namespace lowtide::ui
