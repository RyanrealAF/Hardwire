import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Square, RotateCcw, Plus, Minus } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';

interface Syllable {
  id: number;
  text: string;
  stressed: boolean;
}

const STARTER: Syllable[] = [
  { id: 1, text: 'Run', stressed: true },
  { id: 2, text: 'it', stressed: false },
  { id: 3, text: 'back', stressed: true },
  { id: 4, text: 'we', stressed: false },
  { id: 5, text: 'out', stressed: true },
  { id: 6, text: 'the', stressed: false },
  { id: 7, text: 'door', stressed: true }
];

export const CadenceWorkbench: React.FC = () => {
  const [syllables, setSyllables] = useState<Syllable[]>(STARTER);
  const [bpm, setBpm] = useState(92);
  const [division, setDivision] = useState<2 | 3 | 4>(2);
  const [pocketMs, setPocketMs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [nextId, setNextId] = useState(8);
  const timersRef = useRef<number[]>([]);

  const beatMs = 60000 / bpm;
  const slotMs = beatMs / division;
  const totalDuration = useMemo(() => syllables.length * slotMs, [syllables.length, slotMs]);

  const stop = () => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
    setIsPlaying(false);
    setActiveId(null);
  };

  useEffect(() => () => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const play = () => {
    if (syllables.length === 0) return;
    stop();
    soundEngine.init();
    setIsPlaying(true);
    const startedAt = performance.now();

    syllables.forEach((syllable, index) => {
      const delay = Math.max(0, index * slotMs + pocketMs);
      const timer = window.setTimeout(() => {
        setActiveId(syllable.id);
        const frequency = syllable.stressed ? 310 : 185;
        soundEngine.playTone(frequency, syllable.stressed ? 0.17 : 0.09, syllable.stressed ? 'triangle' : 'sine', syllable.stressed ? 112 : 62);
        if (index === syllables.length - 1) {
          const finishTimer = window.setTimeout(() => {
            setIsPlaying(false);
            setActiveId(null);
          }, Math.max(120, slotMs));
          timersRef.current.push(finishTimer);
        }
      }, delay);
      timersRef.current.push(timer);
    });

    // A positive offset is deliberately a laid-back delivery. A negative
    // offset is clipped at zero for this first syllable, not wrapped early.
    void startedAt;
  };

  const updateSyllable = (id: number, patch: Partial<Syllable>) => {
    setSyllables((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item));
  };

  const addSyllable = () => {
    setSyllables((current) => [...current, { id: nextId, text: 'new', stressed: false }]);
    setNextId((current) => current + 1);
  };

  const reset = () => {
    stop();
    setSyllables(STARTER);
    setBpm(92);
    setDivision(2);
    setPocketMs(0);
    setNextId(8);
  };

  return (
    <section id="cadence-workbench" className="p-6 md:p-8 rounded-2xl bg-white border border-[#E5E1DA] shadow-sm space-y-6 font-sans">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E1DA] pb-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#C5A059]">Interactive Workbench 2.6</span>
          <h4 className="text-xl font-serif font-bold text-[#1A1A1A]">Cadence-to-MIDI Stress Mapper</h4>
          <p className="text-xs text-[#8B8378] mt-1">Break a line into syllables, place the stress, then audition the rhythmic contour.</p>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#F7F3F0] border border-[#E5E1DA] text-xs font-mono">{bpm} BPM</span>
      </header>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-[#8B8378]">Syllable sequence</h5>
            <p className="text-[11px] text-[#8B8378] mt-1">Edit the text. Select a tile to switch its stress.</p>
          </div>
          <button onClick={addSyllable} className="px-3 py-2 rounded-lg border border-[#E5E1DA] bg-[#F7F3F0] text-xs font-bold flex items-center gap-1.5 hover:border-[#C5A059]">
            <Plus className="w-3.5 h-3.5" /> Add syllable
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
          {syllables.map((syllable, index) => {
            const active = isPlaying && activeId === syllable.id;
            return (
              <div key={syllable.id} className={`rounded-xl border p-2 space-y-2 transition-all ${active ? 'border-[#1A1A1A] bg-[#1A1A1A] text-white scale-[1.03]' : syllable.stressed ? 'border-[#C5A059] bg-[#F7F3F0]' : 'border-[#E5E1DA] bg-white'}`}>
                <div className="flex items-center justify-between text-[9px] font-mono opacity-70">
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <button aria-label={`Remove syllable ${index + 1}`} onClick={() => setSyllables((current) => current.filter((item) => item.id !== syllable.id))} className="hover:text-red-600">×</button>
                </div>
                <input
                  aria-label={`Syllable ${index + 1} text`}
                  value={syllable.text}
                  maxLength={12}
                  onChange={(event) => updateSyllable(syllable.id, { text: event.target.value })}
                  className={`w-full min-w-0 text-center text-sm font-bold rounded-md px-1 py-2 outline-none border ${active ? 'bg-white/10 border-white/20 text-white' : 'bg-white border-[#E5E1DA] text-[#1A1A1A]'}`}
                />
                <button
                  onClick={() => updateSyllable(syllable.id, { stressed: !syllable.stressed })}
                  aria-pressed={syllable.stressed}
                  className={`w-full rounded-md py-1.5 text-[9px] font-bold uppercase tracking-wider ${syllable.stressed ? 'bg-[#C5A059] text-white' : active ? 'bg-white/10 text-white' : 'bg-[#F7F3F0] text-[#8B8378]'}`}
                >
                  {syllable.stressed ? 'Stressed' : 'Unstressed'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="space-y-2">
          <span className="block text-xs font-bold uppercase tracking-wider text-[#8B8378]">Subdivision grid</span>
          <select value={division} onChange={(event) => setDivision(Number(event.target.value) as 2 | 3 | 4)} className="w-full rounded-xl border border-[#E5E1DA] bg-white px-3 py-3 text-sm">
            <option value={2}>Eighth notes · 2 slots per beat</option>
            <option value={3}>Triplets · 3 slots per beat</option>
            <option value={4}>Sixteenth notes · 4 slots per beat</option>
          </select>
        </label>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="cadence-bpm" className="font-bold uppercase tracking-wider text-[#8B8378]">Tempo</label>
            <span className="font-mono font-bold">{bpm} BPM</span>
          </div>
          <input id="cadence-bpm" type="range" min="55" max="180" value={bpm} onChange={(event) => setBpm(Number(event.target.value))} className="w-full accent-[#C5A059]" />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="cadence-pocket" className="font-bold uppercase tracking-wider text-[#8B8378]">Pocket offset</label>
          <span className="font-mono font-bold">{pocketMs > 0 ? '+' : ''}{pocketMs} ms</span>
        </div>
        <input id="cadence-pocket" type="range" min="-80" max="80" step="5" value={pocketMs} onChange={(event) => setPocketMs(Number(event.target.value))} className="w-full accent-[#C5A059]" />
        <div className="flex justify-between text-[10px] text-[#8B8378]"><span>Early</span><span>On grid</span><span>Laid back</span></div>
      </div>

      <div className="rounded-xl bg-[#F7F3F0] border border-[#E5E1DA] p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
        <div><span className="block text-[9px] uppercase tracking-wider text-[#8B8378]">Syllables</span><strong className="text-lg font-mono">{syllables.length}</strong></div>
        <div><span className="block text-[9px] uppercase tracking-wider text-[#8B8378]">Stressed</span><strong className="text-lg font-mono">{syllables.filter((item) => item.stressed).length}</strong></div>
        <div><span className="block text-[9px] uppercase tracking-wider text-[#8B8378]">Sequence length</span><strong className="text-lg font-mono">{(totalDuration / 1000).toFixed(2)}s</strong></div>
      </div>

      <footer className="flex flex-wrap items-center gap-3">
        <button onClick={isPlaying ? stop : play} disabled={syllables.length === 0} className={`px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 text-white disabled:opacity-40 ${isPlaying ? 'bg-[#991B1B]' : 'bg-[#1A1A1A] hover:bg-[#2D2A26]'}`}>
          {isPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current text-[#C5A059]" />}
          {isPlaying ? 'Stop cadence' : 'Audition cadence'}
        </button>
        <button onClick={reset} className="px-4 py-3 rounded-xl border border-[#E5E1DA] bg-[#F7F3F0] text-xs font-bold text-[#4A453E] flex items-center gap-2">
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
        <span className="text-[11px] text-[#8B8378]" aria-live="polite">{isPlaying ? 'Auditioning stress pattern…' : 'Tap a syllable tile to change its accent.'}</span>
      </footer>
    </section>
  );
};
