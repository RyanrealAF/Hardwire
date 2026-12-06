# Hardwire Studio Visual and Interaction System

## Source reference

The uploaded Build While Bleeding portfolio establishes the inspectable visual language: asphalt `#11100E`, bone `#E7E0D4`, rust `#C2332B`, bronze `#C5A36A`, chrome `#B9BDC2`; Big Shoulders Display for display typography and Libre Franklin for working text. The portfolio upload is truncated during its embedded reference-art section, so this handoff adopts only the complete, inspectable design rules and CSS interaction primitives. It does not claim to reproduce unseen JavaScript behavior.

## Product translation

Hardwire should read as a working instrument, not a generic course dashboard. Keep the editorial teaching content readable, but make the interactive workbench the visual center of each lesson.

- **Primary surface:** asphalt. Raised panels use near-black brown, with thin graphite borders.
- **Hierarchy:** bone for primary text; chrome for supporting labels; bronze for active controls and measured values; rust for warnings, stress accents, and important state changes.
- **Typography:** Big Shoulders Display for section headings, module identifiers, and large numeric readouts. Libre Franklin for instructions, controls, and paragraphs. Monospace for BPM, milliseconds, Hz, step numbers, and technical values.
- **Shape language:** compact rectangular controls, restrained corner radii, thin borders, clear separators. Avoid soft white cards and oversized pill controls.
- **Mobile first:** horizontal overflow only inside intentionally scrollable grids; controls should remain reachable with one thumb and provide at least a 40–44px hit area.

## Interaction patterns to reuse

The reference stylesheet contains the following hardware-inspired patterns. Treat each as a functional control, not decoration:

1. **Tap-tempo button and LCD readout:** a large tactile button, visible pressed state, and a stable numeric BPM display.
2. **Sixteen-step grid:** distinct active, accented, and current-step states; horizontal scrolling on narrow screens rather than shrinking targets.
3. **Waveform scrubber:** visible playhead and progress; dragging/tapping changes the actual playback position only when audio seeking is supported.
4. **Mixer strips and faders:** vertical level controls with explicit values, mute/solo states, and clear active feedback.
5. **Rotary knobs:** pointer/touch drag, keyboard-accessible value adjustment, visible indicator, and numeric readout.
6. **Chips and toggles:** selected state exposed through `aria-pressed` or `aria-checked`; state must change the underlying model.
7. **Counters and status:** show the actual syllable, note, step, or duration count; use live regions for playback status.
8. **Progress and loading:** progress must reflect real work. Never animate a fake percentage as though processing were occurring.
9. **Expandable lesson/tool cards:** native disclosure behavior, keyboard access, and concise summaries.

## Current implementation boundary

- `src/styles/hardwire-studio.css` introduces the dark studio surface and translates existing light utility classes inside the curriculum shell.
- The cadence mapper, frequency A/B lab, and piano roll remain functional source components with their previously documented limitations.
- The cadence audition still uses scheduled JavaScript timers and synthetic tone pulses. It is not spoken-syllable playback or MIDI export.
- The frequency A/B lab still uses a generated reference oscillator. It does not process imported audio or stems.
- The uploaded portfolio file is a design reference, not a replacement app shell or a source of production audio-engine code.

## Next engineering pass

1. Move timing-sensitive playback to a shared look-ahead scheduler with cancellation and a single transport lifecycle.
2. Make the cadence mapper export a real event sequence before labeling it MIDI-capable.
3. Add a reusable accessible rotary control and vertical fader only when a lesson has a real parameter to control.
4. Add waveform scrubbing only after an audio-buffer playback path exists.
5. Validate every curriculum route, audio start/stop, rapid parameter changes, reduced-motion behavior, and the Capacitor Android WebView.
