import React, { useEffect, useRef, useState } from 'react';
import { Activity, Play, RotateCcw, Square, Volume2 } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';

type Meter = 3 | 4 | 5;
type Subdivision = 1 | 2 | 3 | 4;

const SUBDIVISIONS: { value: Subdivision; label: string; detail: string }[] = [
  { value: 1, label: 'Quarter notes', detail: '1 click per beat' },
  { value: 2, label: 'Eighth notes', detail: '2 clicks per beat' },
  { value: 3, label: 'Triplets', detail: '3 clicks per beat' },
  { value: 4, label: 'Sixteenths', detail: '4 clicks per beat' }
];

export const MetronomeDrill: React.FC = () => {
  const [bpm, setBpm] = useState<number>(85);
  const [meter, setMeter] = useState<Meter>(4);
  const [subdivision, setSubdivision] = useState<Subdivision>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentBeat, setCurrentBeat] = useState<number>(0);
  const [currentSubdivision, setCurrentSubdivision] = useState<number>(0);
  const [tapCount, setTapCount] = useState<number>(0);
  const [tapMessage, setTapMessage] = useState<string>('Tap at least twice to set the tempo.');
  const timerRef = useRef<number | null>(null);
  const tapTimesRef = useRef<number[]>([]);

  const stopMetronome = () => {
    setIsPlaying(false);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setCurrentBeat(0);
    setCurrentSubdivision(0);
  };

  const startMetronome = () => {
    soundEngine.init();
    setIsPlaying(true);
  };

  useEffect(() => {
    if (!isPlaying) return;

    const tickDuration = 60000 / bpm / subdivision;
    const stepsPerBar = meter * subdivision;
    let step = 0;
    let nextTickAt = performance.now();
    let disposed = false;
    let suspended = document.hidden;

    const clearScheduledTick = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const scheduleNextTick = () => {
      if (disposed || suspended || document.hidden) return;
      const delay = Math.max(0, nextTickAt - performance.now());
      timerRef.current = window.setTimeout(tick, delay);
    };

    const tick = () => {
      timerRef.current = null;
      if (disposed || suspended || document.hidden) {
        suspended = true;
        return;
      }

      const now = performance.now();
      const lateness = now - nextTickAt;

      // Timers can be heavily throttled in background tabs or blocked by a
      // busy main thread. Advance past missed slots and emit only one click.
      if (lateness >= tickDuration) {
        const missedTicks = Math.floor(lateness / tickDuration);
        step = (step + missedTicks) % stepsPerBar;
        nextTickAt += missedTicks * tickDuration;
      }

      const beatIndex = Math.floor(step / subdivision);
      const subdivisionIndex = step % subdivision;
      setCurrentBeat(beatIndex + 1);
      setCurrentSubdivision(subdivisionIndex);

      if (subdivisionIndex === 0) {
        soundEngine.playMetronome(undefined, beatIndex === 0);
      } else {
        const isMidpoint = subdivisionIndex === Math.floor(subdivision / 2);
        soundEngine.playHiHat(undefined, isMidpoint ? 72 : 48);
      }

      step = (step + 1) % stepsPerBar;
      nextTickAt += tickDuration;
      scheduleNextTick();
    };

    const pauseForBackground = () => {
      suspended = true;
      clearScheduledTick();
      setCurrentBeat(0);
      setCurrentSubdivision(0);
    };

    const resumeFromBackground = () => {
      if (disposed || document.hidden || !suspended) return;
      // Visibility and page lifecycle events can both fire for one resume.
      // Resume only once so they cannot create duplicate timer chains.
      // Do not replay backgrounded beats. Start a fresh interval from now.
      suspended = false;
      nextTickAt = performance.now() + tickDuration;
      scheduleNextTick();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) pauseForBackground();
      else resumeFromBackground();
    };

    const handlePageHide = () => pauseForBackground();
    const handlePageShow = () => resumeFromBackground();

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);

    if (!suspended) tick();

    return () => {
      disposed = true;
      clearScheduledTick();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [isPlaying, bpm, meter, subdivision]);

  const handleTapTempo = () => {
    soundEngine.init();
    soundEngine.playMetronome();
    const now = performance.now();
    const previous = tapTimesRef.current;
    const next = previous.length > 0 && now - previous[previous.length - 1] > 2000
      ? [now]
      : [...previous, now].slice(-5);

    tapTimesRef.current = next;
    setTapCount(next.length);

    if (next.length >= 2) {
      const intervals = next.slice(1).map((time, index) => time - next[index]).sort((a, b) => a - b);
      const middle = Math.floor(intervals.length / 2);
      const medianInterval = intervals.length % 2
        ? intervals[middle]
        : (intervals[middle - 1] + intervals[middle]) / 2;
      const estimatedBpm = Math.min(220, Math.max(40, Math.round(60000 / medianInterval)));
      setBpm(estimatedBpm);
      setTapMessage(`Tempo detected: ${estimatedBpm} BPM · based on ${intervals.length} intervals`);
    } else {
      setTapMessage('Keep tapping. One more tap will establish the tempo.');
    }
  };

  const resetTempo = () => {
    setBpm(85);
    tapTimesRef.current = [];
    setTapCount(0);
    setTapMessage('Tap at least twice to set the tempo.');
  };

  return (
    <div id="metronome-drill-widget" className="p-6 md:p-8 rounded-2xl bg-[#FFFFFF] border border-[#E5E1DA] shadow-sm space-y-6 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E1DA] pb-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#C5A059]">
            Interactive Drill 1.1
          </span>
          <h4 className="text-xl font-serif font-bold text-[#1A1A1A]">
            Motor-Vocal Independence Trainer
          </h4>
          <p className="text-xs text-[#8B8378] mt-1">Build the clock, then put your voice on top of it.</p>
        </div>
        <span className="text-xs px-3 py-1 rounded-full bg-[#F7F3F0] text-[#1A1A1A] font-mono border border-[#E5E1DA]">
          {bpm} BPM · {(60000 / bpm).toFixed(0)} ms / beat
        </span>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2" aria-label={`${meter} beat measure`}>
        {Array.from({ length: meter }, (_, index) => {
          const beatNumber = index + 1;
          const isActive = isPlaying && currentBeat === beatNumber;
          const isDownbeat = index === 0;
          return (
            <div
              key={beatNumber}
              aria-current={isActive ? 'step' : undefined}
              className={`flex flex-col items-center justify-center min-h-24 p-3 rounded-xl border transition-all duration-100 ${
                isActive
                  ? isDownbeat
                    ? 'bg-[#1A1A1A] text-white border-[#1A1A1A] scale-[1.03] shadow-md'
                    : 'bg-[#C5A059] text-white border-[#C5A059] scale-[1.03] shadow-md'
                  : 'bg-[#F7F3F0] border-[#E5E1DA] text-[#8B8378]'
              }`}
            >
              <span className="text-3xl font-serif font-bold">{beatNumber}</span>
              <span className="text-[9px] uppercase font-bold tracking-widest mt-1">
                {isDownbeat ? 'Downbeat' : 'Pulse'}
              </span>
              <span className="flex gap-1 mt-2" aria-hidden="true">
                {Array.from({ length: subdivision }, (_, subIndex) => (
                  <span
                    key={subIndex}
                    className={`w-1.5 h-1.5 rounded-full ${
                      isActive && currentSubdivision === subIndex ? 'bg-white' : 'bg-current opacity-30'
                    }`}
                  />
                ))}
              </span>
            </div>
          );
        })}
      </div>

      <div className="p-5 rounded-xl bg-[#F7F3F0] border-l-4 border-[#C5A059] text-xs font-serif text-[#4A453E] space-y-1.5">
        <p className="font-sans font-bold text-[#1A1A1A] flex items-center gap-1.5 text-xs uppercase tracking-wider">
          <Activity className="w-4 h-4 text-[#C5A059]" /> Physical execution drill
        </p>
        <p className="leading-relaxed">
          Keep one hand on the main beat. Let the subdivisions happen underneath it. Speak the phrase without speeding up to chase the syllables:
          <span className="text-[#1A1A1A] font-serif italic text-sm mt-1 block">
            “Run it back, we out the door, moving fast across the floor.”
          </span>
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="space-y-2">
          <span className="block text-xs font-bold uppercase tracking-wider text-[#8B8378]">Time signature</span>
          <select
            aria-label="Time signature"
            value={meter}
            onChange={(event) => setMeter(Number(event.target.value) as Meter)}
            className="w-full rounded-xl border border-[#E5E1DA] bg-white px-3 py-3 text-sm text-[#1A1A1A]"
          >
            <option value={3}>3/4 · three beats</option>
            <option value={4}>4/4 · four beats</option>
            <option value={5}>5/4 · five beats</option>
          </select>
        </label>
        <label className="space-y-2">
          <span className="block text-xs font-bold uppercase tracking-wider text-[#8B8378]">Subdivision</span>
          <select
            aria-label="Subdivision"
            value={subdivision}
            onChange={(event) => setSubdivision(Number(event.target.value) as Subdivision)}
            className="w-full rounded-xl border border-[#E5E1DA] bg-white px-3 py-3 text-sm text-[#1A1A1A]"
          >
            {SUBDIVISIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label} · {option.detail}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="metronome-bpm-slider" className="text-xs font-bold uppercase tracking-wider text-[#8B8378]">Tempo</label>
          <span className="font-mono text-sm font-bold text-[#1A1A1A]">{bpm} BPM</span>
        </div>
        <input
          id="metronome-bpm-slider"
          type="range"
          min="40"
          max="220"
          value={bpm}
          onChange={(event) => setBpm(Number(event.target.value))}
          className="w-full accent-[#C5A059] cursor-pointer"
        />
        <div className="flex justify-between text-[10px] font-mono text-[#8B8378]">
          <span>40 BPM</span><span>130 BPM</span><span>220 BPM</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          id="metronome-toggle-btn"
          onClick={isPlaying ? stopMetronome : startMetronome}
          className={`px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
            isPlaying ? 'bg-[#991B1B] hover:bg-[#7F1D1D] text-white' : 'bg-[#1A1A1A] hover:bg-[#2D2A26] text-white'
          }`}
        >
          {isPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current text-[#C5A059]" />}
          {isPlaying ? 'Stop Clock' : 'Start Master Clock'}
        </button>
        <button
          id="tap-along-btn"
          onClick={handleTapTempo}
          className="px-4 py-3 rounded-xl font-semibold text-xs bg-[#F7F3F0] hover:bg-[#E5E1DA] text-[#1A1A1A] border border-[#E5E1DA] flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Volume2 className="w-4 h-4 text-[#C5A059]" /> Tap Tempo
        </button>
        <button
          onClick={resetTempo}
          title="Reset tempo and tap history"
          className="p-3 rounded-xl text-[#8B8378] hover:text-[#1A1A1A] border border-[#E5E1DA] transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      <div className="text-xs text-center font-mono py-3 px-4 rounded-lg bg-[#F7F3F0] border border-[#E5E1DA] text-[#2D2A26]" aria-live="polite">
        {tapMessage}
        {tapCount > 0 && <span className="block mt-1 text-[10px] text-[#8B8378]">Tap history: {tapCount}/5</span>}
      </div>
    </div>
  );
};
