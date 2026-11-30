#include "PluginProcessor.h"
#include "ui/PluginEditor.h"

LowTideCE3BProcessor::LowTideCE3BProcessor()
    : AudioProcessor (BusesProperties()
                          .withInput  ("Input",  juce::AudioChannelSet::stereo(), true)
                          .withOutput ("Output", juce::AudioChannelSet::stereo(), true)),
      apvts_ (*this, nullptr, "LowTideCE3BState", lowtide::createParameterLayout())
{
    bypassParam_      = apvts_.getRawParameterValue (lowtide::ParamIDs::bypass);
    effectLevelParam_ = apvts_.getRawParameterValue (lowtide::ParamIDs::effectLevel);
    lowFilterParam_   = apvts_.getRawParameterValue (lowtide::ParamIDs::lowFilter);
    rateParam_        = apvts_.getRawParameterValue (lowtide::ParamIDs::rate);
    depthParam_       = apvts_.getRawParameterValue (lowtide::ParamIDs::depth);
    stereoModeParam_  = apvts_.getRawParameterValue (lowtide::ParamIDs::stereoMode);
    voicingParam_     = apvts_.getRawParameterValue (lowtide::ParamIDs::voicing);

    setLatencySamples (0);
}

void LowTideCE3BProcessor::prepareToPlay (double sampleRate, int /*samplesPerBlock*/)
{
    pullParametersFromAPVTS();
    dsp_.prepare (sampleRate);
    setLatencySamples (0);
}

void LowTideCE3BProcessor::releaseResources()
{
    dsp_.reset();
}

bool LowTideCE3BProcessor::isBusesLayoutSupported (const BusesLayout& layouts) const
{
    const auto& mainOut = layouts.getMainOutputChannelSet();
    const auto& mainIn  = layouts.getMainInputChannelSet();

    // Support Mono->Mono, Mono->Stereo (classic pedal mono in -> stereo A/B out), and Stereo->Stereo
    if (mainOut != juce::AudioChannelSet::mono() && mainOut != juce::AudioChannelSet::stereo())
        return false;

    if (mainIn != juce::AudioChannelSet::mono() && mainIn != juce::AudioChannelSet::stereo())
        return false;

    return true;
}

void LowTideCE3BProcessor::pullParametersFromAPVTS() noexcept
{
    lowtide::dsp::DSPParameters p;
    p.engaged     = (bypassParam_->load (std::memory_order_relaxed) < 0.5f);
    p.effectLevel = static_cast<double> (effectLevelParam_->load (std::memory_order_relaxed));
    p.lowFilterHz = static_cast<double> (lowFilterParam_->load (std::memory_order_relaxed));
    p.rateNorm    = static_cast<double> (rateParam_->load (std::memory_order_relaxed));
    p.depthNorm   = static_cast<double> (depthParam_->load (std::memory_order_relaxed));
    p.stereoMode  = (stereoModeParam_->load (std::memory_order_relaxed) < 0.5f);
    p.dimension   = (voicingParam_->load (std::memory_order_relaxed) >= 0.5f);
    dsp_.setParameters (p);
}

template <typename SampleType>
void LowTideCE3BProcessor::processInternal (juce::AudioBuffer<SampleType>& buffer)
{
    juce::ScopedNoDenormals noDenormals;

    const int numSamples = buffer.getNumSamples();
    const int totalIn    = getTotalNumInputChannels();
    const int totalOut   = getTotalNumOutputChannels();

    for (int ch = totalIn; ch < totalOut; ++ch)
        buffer.clear (ch, 0, numSamples);

    if (numSamples <= 0 || totalOut == 0)
        return;

    pullParametersFromAPVTS();

    auto* leftPtr  = buffer.getWritePointer (0);
    auto* rightPtr = (totalOut > 1) ? buffer.getWritePointer (1) : nullptr;
    const bool hasStereoIn = (totalIn > 1 && rightPtr != nullptr);

    for (int n = 0; n < numSamples; ++n)
    {
        const double inL = static_cast<double> (leftPtr[n]);
        const double inR = hasStereoIn ? static_cast<double> (rightPtr[n]) : inL;

        double outL = 0.0;
        double outR = 0.0;
        dsp_.processStereoSample (inL, inR, outL, outR);

        if (rightPtr != nullptr)
        {
            leftPtr[n]  = static_cast<SampleType> (outL);
            rightPtr[n] = static_cast<SampleType> (outR);
        }
        else
        {
            // Mono output track: sum Output A + Output B cleanly (or take Output A)
            leftPtr[n] = static_cast<SampleType> (outL);
        }
    }

    lfoTelemetry_.store (static_cast<float> (dsp_.getLastLfoPrimary()), std::memory_order_relaxed);
}

void LowTideCE3BProcessor::processBlock (juce::AudioBuffer<float>& buffer, juce::MidiBuffer&)
{
    processInternal (buffer);
}

void LowTideCE3BProcessor::processBlock (juce::AudioBuffer<double>& buffer, juce::MidiBuffer&)
{
    processInternal (buffer);
}

juce::AudioProcessorParameter* LowTideCE3BProcessor::getBypassParameter() const
{
    return apvts_.getParameter (lowtide::ParamIDs::bypass);
}

int LowTideCE3BProcessor::getNumPrograms()
{
    return static_cast<int> (lowtide::kFactoryPresets.size());
}

int LowTideCE3BProcessor::getCurrentProgram()
{
    return currentProgramIndex_;
}

void LowTideCE3BProcessor::setCurrentProgram (int index)
{
    if (index < 0 || index >= getNumPrograms())
        return;

    currentProgramIndex_ = index;
    const auto& preset = lowtide::kFactoryPresets[static_cast<size_t> (index)];

    auto setParam = [this] (const char* id, float plainValue)
    {
        if (auto* param = apvts_.getParameter (id))
            param->setValueNotifyingHost (param->convertTo0to1 (plainValue));
    };

    setParam (lowtide::ParamIDs::bypass,      0.0f);
    setParam (lowtide::ParamIDs::effectLevel, preset.effectLevel);
    setParam (lowtide::ParamIDs::lowFilter,   preset.lowFilterHz);
    setParam (lowtide::ParamIDs::rate,        preset.rate);
    setParam (lowtide::ParamIDs::depth,       preset.depth);
    setParam (lowtide::ParamIDs::stereoMode,  static_cast<float> (preset.stereoMode));
    setParam (lowtide::ParamIDs::voicing,     static_cast<float> (preset.voicing));
}

const juce::String LowTideCE3BProcessor::getProgramName (int index)
{
    if (index >= 0 && index < getNumPrograms())
        return lowtide::kFactoryPresets[static_cast<size_t> (index)].name;
    return {};
}

void LowTideCE3BProcessor::changeProgramName (int /*index*/, const juce::String& /*newName*/)
{
}

void LowTideCE3BProcessor::getStateInformation (juce::MemoryBlock& destData)
{
    auto state = apvts_.copyState();
    std::unique_ptr<juce::XmlElement> xml (state.createXml());
    if (xml != nullptr)
    {
        xml->setAttribute ("pluginVersion", JucePlugin_VersionString);
        xml->setAttribute ("currentProgram", currentProgramIndex_);
        copyXmlToBinary (*xml, destData);
    }
}

void LowTideCE3BProcessor::setStateInformation (const void* data, int sizeInBytes)
{
    std::unique_ptr<juce::XmlElement> xmlState (getXmlFromBinary (data, sizeInBytes));
    if (xmlState != nullptr && xmlState->hasTagName (apvts_.state.getType()))
    {
        currentProgramIndex_ = xmlState->getIntAttribute ("currentProgram", 0);
        apvts_.replaceState (juce::ValueTree::fromXml (*xmlState));
    }
}

juce::AudioProcessorEditor* LowTideCE3BProcessor::createEditor()
{
    return new LowTideCE3BEditor (*this);
}

juce::AudioProcessor* JUCE_CALLTYPE createPluginFilter()
{
    return new LowTideCE3BProcessor();
}
