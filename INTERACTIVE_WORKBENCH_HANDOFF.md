# Interactive Workbench Source Handoff

This branch expands the editable React source for The Hardwire Method. It is intentionally a source-code handoff: the Android/offline bundle has not been rebuilt here.

## Changes in this branch

### Build While Bleeding studio visual system
- `src/styles/hardwire-studio.css` adds the portfolio's asphalt, bone, rust, bronze, and chrome palette as reusable studio tokens.
- `src/index.css` loads the new scoped studio stylesheet.
- `src/App.tsx` applies the dark studio shell to curriculum, lesson, navigation, and workbench surfaces.
- `HARDWIRE_STUDIO_VISUAL_SYSTEM.md` documents the design translation, interaction patterns, implementation boundaries, and next engineering pass.
- Big Shoulders Display is used for display hierarchy; Libre Franklin remains the working interface font.
- Focus states, touch handling, range controls, scrollbars, and reduced-motion behavior are included in the scoped stylesheet.

### Timing and pocket controls
- `src/components/interactive/MetronomeDrill.tsx`
  - Tap-tempo estimation using the median of recent tap intervals.
  - 3/4, 4/4, and 5/4 meters.
  - Quarter, eighth, triplet, and sixteenth subdivisions.
  - 40–220 BPM range and live beat/subdivision indicators.
  - Drift-aware timeout scheduling.

- Background/resume safety: the metronome clears its timer chain when the document is hidden or the page is hidden, then re-anchors on resume. It skips elapsed slots after timer throttling and emits at most one current click rather than replaying missed clicks. Duplicate visibility/page lifecycle resume events are guarded against creating multiple timer chains.
- `src/components/interactive/PocketOffsetSimulator.tsx`
  - Ahead, on-grid, and behind presets.
  - -60ms to +60ms offset range and adjustable tempo.
  - Drum and vocal events share a future AudioContext time reference.
- `src/audio/soundEngine.ts`
  - `playTone` accepts an optional scheduled AudioContext start time. Existing call sites remain valid.

### New cadence workbench
- `src/components/interactive/CadenceWorkbench.tsx`
  - Editable syllable tiles.
  - Per-syllable stress toggles and add/remove controls.
  - Eighth-note, triplet, and sixteenth-note placement grids.
  - Adjustable tempo and early/late pocket offset.
  - Audition playback with stress represented by contrasting tone and velocity.
- Registered in `src/components/ChapterView.tsx` for the existing `cadence-to-midi` curriculum lesson.

### Frequency A/B listening lab
- `src/components/interactive/FrequencyABLab.tsx`
  - Sweepable parametric center frequency with quick frequency presets.
  - Bypass, −6 dB cut, and +4 dB boost auditions through the existing synthetic audio engine.
  - This is a reference oscillator exercise, not processing of an imported audio track.
  - Registered to the existing `frequency-spectrum-eq` lesson.

### Piano-roll improvements
- `src/components/interactive/PianoRollWidget.tsx`
  - Adjustable sequence tempo (50–180 BPM).
  - Per-note velocity stored with each note.
  - New-note velocity control and velocity feedback on populated grid cells.
  - Accessible labels for grid cells.

### Curriculum routing
- `src/components/ChapterView.tsx` now routes every `interactiveWidgetId` currently declared in `src/data/curriculumData.ts`.
- Previously unhandled aliases such as `pocket-explorer`, `frequency-physics`, `cadence-to-midi`, `swing-shaper`, and `signal-chain-flow` now resolve to their corresponding existing or new workbenches.

## Required validation before release

1. Run `npm ci` (or the project's normal lockfile-based install).
2. Run `npm run lint` and `npm run build`.
3. Fix any TypeScript, lint, or bundler errors before merging.
4. Test all 31 curriculum widget IDs by navigating through each lesson.
5. Test audio start/stop, rapid control changes, and navigation away while playback is active.
6. Test on a physical Android device in the Capacitor/WebView build, including the first audio gesture and background/resume behavior.
7. Rebuild the Android distribution only after source validation: `npm run build:android`.
8. Confirm the generated offline assets in the Android repository match the new `dist/` output.

## Known follow-up work

- The cadence workbench currently uses synthetic pitched pulses as a stress/timing guide, not spoken syllable playback or MIDI export.
- The frequency A/B lab auditions a generated reference oscillator. It does not yet process uploaded/imported stems or audio files.
- The piano roll remains a 16-step, single-octave editor. A next pass can add note length, drag-to-move, multi-octave range, drum lanes, pattern export, and undo.
- The timing widgets use JavaScript timers for visual state. For a production sequencer, move event scheduling to a shared look-ahead scheduler and add cancellation/transport lifecycle handling.
- The portfolio reference file uploaded in this conversation ends partway through its embedded reference-art data. Its complete visual tokens and stylesheet patterns were inspectable; unseen or truncated behavior was not treated as a specification.
- Add automated tests for tap-tempo median calculation, grid-to-time conversion, and widget ID coverage.

Do not copy individual built files into the Android asset folder manually until the validated Vite build output is available.
