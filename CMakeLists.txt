cmake_minimum_required(VERSION 3.22)

project(LowTideCE3B VERSION 1.0.0 LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

# Export compile commands for IDEs
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

option(LOWTIDE_BUILD_TESTS "Build automated DSP verification tests" ON)
option(LOWTIDE_COPY_PLUGIN_AFTER_BUILD "Copy built VST3/AU plugin to system plugin folder after build" OFF)

# ------------------------------------------------------------------------------
# Fetch JUCE 8 (or use local JUCE_DIR if provided)
# ------------------------------------------------------------------------------
if(DEFINED JUCE_DIR AND EXISTS "${JUCE_DIR}/CMakeLists.txt")
    message(STATUS "Using local JUCE from: ${JUCE_DIR}")
    add_subdirectory("${JUCE_DIR}" "${CMAKE_BINARY_DIR}/JUCE" EXCLUDE_FROM_ALL)
else()
    include(FetchContent)
    FetchContent_Declare(
        JUCE
        GIT_REPOSITORY https://github.com/juce-framework/JUCE.git
        GIT_TAG        8.0.9
        GIT_SHALLOW    TRUE
    )
    FetchContent_MakeAvailable(JUCE)
endif()

# ------------------------------------------------------------------------------
# Determine Plugin Formats per Platform
# ------------------------------------------------------------------------------
set(LOWTIDE_PLUGIN_FORMATS VST3 Standalone)
if(APPLE)
    list(APPEND LOWTIDE_PLUGIN_FORMATS AU)
endif()

# ------------------------------------------------------------------------------
# LowTide CE-3B Audio Plugin Target
# ------------------------------------------------------------------------------
juce_add_plugin(LowTideCE3B
    COMPANY_NAME                "HGTech"
    COMPANY_WEBSITE             "https://hgtech.info"
    COMPANY_EMAIL               "support@hgtech.info"
    PLUGIN_MANUFACTURER_CODE    Hgtc
    PLUGIN_CODE                 Ce3b
    BUNDLE_ID                   "info.hgtech.lowtide.ce3b"
    IS_SYNTH                    FALSE
    NEEDS_MIDI_INPUT            FALSE
    NEEDS_MIDI_OUTPUT           FALSE
    IS_MIDI_EFFECT              FALSE
    EDITOR_WANTS_KEYBOARD_FOCUS TRUE
    COPY_PLUGIN_AFTER_BUILD     ${LOWTIDE_COPY_PLUGIN_AFTER_BUILD}
    PRODUCT_NAME                "LowTide CE-3B"
    DESCRIPTION                 "Bass Chorus Ensemble - Dual-BBD Stereo Chorus with LR4 Sub-Bass Preservation"
    FORMATS                     ${LOWTIDE_PLUGIN_FORMATS}
    VST3_CATEGORIES             "Fx" "Modulation" "Chorus"
    AU_MAIN_TYPE                "kAudioUnitType_Effect"
    VST3_CAN_REPLACE_VST2       FALSE
)

juce_generate_juce_header(LowTideCE3B)

target_sources(LowTideCE3B
    PRIVATE
        plugin/source/PluginProcessor.cpp
        plugin/source/PluginProcessor.h
        plugin/source/Parameters.h
        plugin/source/dsp/LR4Crossover.h
        plugin/source/dsp/RoundedTriangleLFO.h
        plugin/source/dsp/AnalogBBDLine.h
        plugin/source/dsp/BassChorusDSP.h
        plugin/source/ui/PedalLookAndFeel.h
        plugin/source/ui/StompboxComponents.h
        plugin/source/ui/PluginEditor.cpp
        plugin/source/ui/PluginEditor.h
)

target_include_directories(LowTideCE3B
    PRIVATE
        "${CMAKE_CURRENT_SOURCE_DIR}/plugin/source"
)

target_compile_definitions(LowTideCE3B
    PUBLIC
        JUCE_WEB_BROWSER=0
        JUCE_USE_CURL=0
        JUCE_VST3_CAN_REPLACE_VST2=0
        JUCE_DISPLAY_SPLASH_SCREEN=0
        JUCE_REPORT_APP_USAGE=0
        DONT_SET_USING_JUCE_NAMESPACE=1
)

target_link_libraries(LowTideCE3B
    PRIVATE
        juce::juce_audio_utils
        juce::juce_audio_processors
        juce::juce_dsp
        juce::juce_gui_extra
    PUBLIC
        juce::juce_recommended_config_flags
        juce::juce_recommended_lto_flags
        juce::juce_recommended_warning_flags
)

if(MSVC)
    target_compile_options(LowTideCE3B PRIVATE /W4 /permissive- /utf-8)
else()
    target_compile_options(LowTideCE3B PRIVATE -Wall -Wextra)
endif()

# ------------------------------------------------------------------------------
# Automated DSP Verification Tests (QA-01 through QA-04)
# ------------------------------------------------------------------------------
if(LOWTIDE_BUILD_TESTS)
    enable_testing()
    add_executable(LowTideCE3B_DSPTests
        plugin/tests/DSPVerificationTests.cpp
        plugin/source/dsp/LR4Crossover.h
        plugin/source/dsp/RoundedTriangleLFO.h
        plugin/source/dsp/AnalogBBDLine.h
        plugin/source/dsp/BassChorusDSP.h
    )
    target_include_directories(LowTideCE3B_DSPTests
        PRIVATE
            "${CMAKE_CURRENT_SOURCE_DIR}/plugin/source"
    )
    if(MSVC)
        target_compile_options(LowTideCE3B_DSPTests PRIVATE /W4 /permissive- /utf-8)
    else()
        target_compile_options(LowTideCE3B_DSPTests PRIVATE -Wall -Wextra)
    endif()
    add_test(NAME DSPVerificationTests COMMAND LowTideCE3B_DSPTests)
endif()
