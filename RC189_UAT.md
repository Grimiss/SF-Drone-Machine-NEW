# RC189 hybrid mikroSEQ — experimental UAT
Based on RC188. Existing shared MIDI editor retained. Adds OSC 3 wavetable, shared oscillator gestures, modulation lane and hybrid presets. Older patches default OSC 3 off.
Regression suite: 1130 passed, 39 failed, 1169 total (same counts as RC188). No fresh end-to-end Windows or AudioWorklet test performed for this package. Modulation lane, presets, audio compatibility and CPU load require UAT. Keep RC188 for rollback.
Test: load old patch, compare sound; enable OSC 3 and cycle families/shape/tuning; blend three oscillators; assign simultaneous gestures; test modulation lane in LIVE/SEQ/MIDI; save/reload patch and project; test tape recording and shared editor.
