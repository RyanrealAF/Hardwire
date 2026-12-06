import React, { useEffect, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';

type PocketPreset = 'ahead' | 'center' | 'behind';

const PRESETS: Record<PocketPreset, { title: string; genre: string; desc: string }> = {
  ahead: {
    title: 'Ahead of the beat',
    genre: 'Urgent · forward-driving',
    desc: 'The vocal arrives before the drum transient. The result can feel impatient, urgent, or deliberately pushed.'
  },
  center: {
    title: 'On the grid',
    genre: 'Direct · tightly aligned',
    desc: 'The vocal and drum transient share the same timing reference. This is the neutral starting point, not a universal ideal.'
  },
  behind: {
    title: 'Behind the beat',
    genre: 'Relaxed · laid-back bounce',
    desc: 'The vocal lands after the drum transient. Small delays can create space and weight without changing the tempo.'
  }
};

export const PocketOffsetSimulator: React.FC = () => {
  const [offsetMs, setOffsetMs] = useState<number>(45);
  const [bpm, setBpm] = useState<number>(85);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activeBeat, setActiveBeat] = useState<number>(0);
  const timerRef = useRef<number | null>(null);

  const currentPreset: PocketPreset = offsetMs < -8 ? 'ahead' : offsetMs > 8 ? 'behind' : 'center';

  useEffect(() => {
    if (!isPlaying) {
      setActiveBeat(0);
      return;
    }

    soundEngine.init();
    const beatIntervalMs = 60000 / bpm;
    let beat = 0;

    const scheduleBeat = () => {
      beat = (beat % 4) + 1;
      setActiveBeat(beat);

      // Schedule the drum and vocal against the same future audio-clock anchor.
      // A short look-ahead keeps negative offsets genuinely ahead of the grid.
      const beatAt = soundEngine.getCurrentTime() + 0.12;
      if (beat === 1 || beat === 3) {
        soundEngine.playKick(beatAt, 110, true);
      } else {
        soundEngine.playSnare(beatAt, 110);
      }
      soundEngine.playHiHat(beatAt, 50);
      soundEngine.playTone(220, 0.1, 'triangle', 100, undefined, beatAt + offsetMs / 1000);

      timerRef.current = window.setTimeout(scheduleBeat, beatIntervalMs);
    };

    scheduleBeat();
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isPlaying, bpm, offsetMs]);

  const stopPlayback = () => {
    setIsPlaying(false);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setActiveBeat(0);
  };

  return (
    <div id="pocket-offset-widget" className="p-6 md:p-8 rounded-2xl bg-[#FFFFFF] border border-[#E5E1DA] shadow-sm space-y-6 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E1DA] pb-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#C5A059]">
            Interactive Drill 1.5
          </span>
          <h4 className="text-xl font-serif font-bold text-[#1A1A1A]">
            The Pocket: Microtiming Simulator
          </h4>
          <p className="text-xs text-[#8B8378] mt-1">Move the vocal around the drum grid. Hear the timing change without changing BPM.</p>
        </div>
        <span className="text-xs font-mono px-3 py-1 rounded-full bg-[#F7F3F0] border border-[#E5E1DA] text-[#1A1A1A]">
          {bpm} BPM
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {([
          { label: 'Ahead · −30ms', value: -30 },
          { label: 'On grid · 0ms', value: 0 },
          { label: 'Behind · +45ms', value: 45 }
        ]).map((preset) => (
          <button
            key={preset.value}
            onClick={() => setOffsetMs(preset.value)}
            aria-pressed={offsetMs === preset.value}
            className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-all ${
              offsetMs === preset.value
                ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                : 'bg-[#F7F3F0] text-[#8B8378] border-[#E5E1DA] hover:border-[#C5A059]'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="p-5 rounded-xl bg-[#F7F3F0] border border-[#E5E1DA] space-y-4">
        <div className="flex items-center justify-between gap-3 text-xs font-mono">
          <span className="text-[#8B8378]">Vocal timing relative to drum</span>
          <span className={`font-bold ${offsetMs < 0 ? 'text-[#991B1B]' : offsetMs > 0 ? 'text-[#8B6B2E]' : 'text-[#1A1A1A]'}`}>
            {offsetMs > 0 ? '+' : ''}{offsetMs} ms
          </span>
        </div>
        <div className="relative h-24 rounded-xl bg-white border border-[#E5E1DA] overflow-hidden">
          <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-[#1A1A1A] z-10">
            <span className="absolute top-1 left-2 whitespace-nowrap text-[9px] font-mono text-[#8B8378]">DRUM GRID · 0ms</span>
          </div>
          <div
            className="absolute top-7 bottom-3 w-16 rounded-lg bg-[#C5A059] text-white flex flex-col items-center justify-center shadow-md z-20 transition-all duration-100"
            style={{ left: `calc(50% + ${(offsetMs / 60) * 42}%)`, transform: 'translateX(-50%)' }}
          >
            <span className="text-[10px] font-bold leading-none">VOCAL</span>
            <span className="text-[9px] font-mono leading-none mt-1">{offsetMs > 0 ? '+' : ''}{offsetMs}ms</span>
          </div>
        </div>
        <div className="flex justify-between text-[10px] font-mono text-[#8B8378]">
          <span>−60ms · Ahead</span><span>Aligned</span><span>+60ms · Behind</span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3 text-xs font-mono">
          <label htmlFor="pocket-offset-slider" className="font-bold uppercase tracking-wider text-[#8B8378]">Microtiming offset</label>
          <span className="font-bold text-[#1A1A1A]">{offsetMs > 0 ? '+' : ''}{offsetMs} ms</span>
        </div>
        <input
          id="pocket-offset-slider"
          type="range"
          min="-60"
          max="60"
          step="1"
          value={offsetMs}
          onChange={(event) => setOffsetMs(Number(event.target.value))}
          className="w-full h-2 bg-[#E5E1DA] rounded-lg appearance-none cursor-pointer accent-[#C5A059]"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3 text-xs font-mono">
          <label htmlFor="pocket-bpm-slider" className="font-bold uppercase tracking-wider text-[#8B8378]">Tempo</label>
          <span className="font-bold text-[#1A1A1A]">{bpm} BPM</span>
        </div>
        <input
          id="pocket-bpm-slider"
          type="range"
          min="60"
          max="160"
          value={bpm}
          onChange={(event) => setBpm(Number(event.target.value))}
          className="w-full accent-[#C5A059] cursor-pointer"
        />
      </div>

      <div className="p-5 rounded-xl bg-[#F7F3F0] border-l-4 border-[#C5A059] space-y-1.5 font-serif">
        <div className="flex flex-wrap items-center justify-between gap-2 font-sans">
          <h5 className="font-bold text-sm text-[#1A1A1A]">{PRESETS[currentPreset].title}</h5>
          <span className="text-xs text-[#8B8378] font-mono">{PRESETS[currentPreset].genre}</span>
        </div>
        <p className="text-xs text-[#4A453E] leading-relaxed">{PRESETS[currentPreset].desc}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          onClick={() => {
            if (isPlaying) stopPlayback();
            else {
              soundEngine.init();
              setIsPlaying(true);
            }
          }}
          className={`px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer ${
            isPlaying ? 'bg-[#991B1B] text-white' : 'bg-[#1A1A1A] hover:bg-[#2D2A26] text-white'
          }`}
        >
          {isPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current text-[#C5A059]" />}
          {isPlaying ? 'Stop Pocket Audit' : 'Listen to Pocket'}
        </button>
        <span className="text-xs text-[#8B8378] font-mono" aria-live="polite">
          {isPlaying ? `Beat ${activeBeat} / 4 · live comparison` : 'Playback stopped'}
        </span>
      </div>
    </div>
  );
};
