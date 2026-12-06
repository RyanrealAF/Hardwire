import React, { useState } from 'react';
import { Play, RotateCcw, Volume2 } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';

type CompareMode = 'bypass' | 'cut' | 'boost';

const describeBand = (hz: number) => {
  if (hz < 180) return 'Low-end weight';
  if (hz < 350) return 'Low-mid body / mud';
  if (hz < 700) return 'Boxiness / warmth';
  if (hz < 1500) return 'Midrange focus';
  if (hz < 3500) return 'Vocal presence';
  return 'Upper presence / edge';
};

export const FrequencyABLab: React.FC = () => {
  const [frequency, setFrequency] = useState(300);
  const [mode, setMode] = useState<CompareMode>('bypass');
  const [lastPlayed, setLastPlayed] = useState('Nothing auditioned yet');

  const audition = (nextMode: CompareMode) => {
    soundEngine.init();
    setMode(nextMode);
    const toneFrequency = 110;
    if (nextMode === 'bypass') {
      soundEngine.playTone(toneFrequency, 1.1, 'sawtooth', 96);
      setLastPlayed('Bypass · unprocessed reference');
      return;
    }

    const filter = soundEngine.createParametricEQNode(nextMode === 'cut', frequency);
    soundEngine.playTone(toneFrequency, 1.1, 'sawtooth', 96, filter ?? undefined);
    setLastPlayed(nextMode === 'cut'
      ? `Cut · −6 dB around ${frequency} Hz`
      : `Boost · +4 dB around ${frequency} Hz`);
  };

  const reset = () => {
    setFrequency(300);
    setMode('bypass');
    setLastPlayed('Nothing auditioned yet');
  };

  return (
    <section id="frequency-ab-lab" className="p-6 md:p-8 rounded-2xl bg-white border border-[#E5E1DA] shadow-sm space-y-6 font-sans">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E1DA] pb-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#C5A059]">Interactive Lab 2.9</span>
          <h4 className="text-xl font-serif font-bold text-[#1A1A1A]">Frequency A/B: Find the Problem Zone</h4>
          <p className="text-xs text-[#8B8378] mt-1">Sweep a parametric band and compare bypass, cut, and boost.</p>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#F7F3F0] border border-[#E5E1DA] text-xs font-mono">{frequency} Hz</span>
      </header>

      <div className="rounded-xl bg-[#1A1A1A] text-white p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[10px] uppercase tracking-wider text-[#C5A059] font-bold">Sweep target</span>
          <span className="font-mono text-xl font-bold">{frequency} Hz</span>
        </div>
        <div className="relative h-3 rounded-full bg-[#4A453E] overflow-hidden">
          <div className="absolute inset-y-0 left-0 bg-[#C5A059] rounded-full" style={{ width: `${((frequency - 80) / 1920) * 100}%` }} />
          <div className="absolute inset-y-0 left-1/2 w-px bg-white/40" />
        </div>
        <div className="flex justify-between text-[9px] font-mono text-[#A69D91]"><span>80 Hz</span><span>1 kHz</span><span>2 kHz</span></div>
        <p className="text-sm font-serif text-[#E5E1DA]">{describeBand(frequency)}</p>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between items-center text-xs">
          <label htmlFor="eq-sweep-frequency" className="font-bold uppercase tracking-wider text-[#8B8378]">Parametric center frequency</label>
          <span className="font-mono font-bold text-[#1A1A1A]">{frequency} Hz</span>
        </div>
        <input id="eq-sweep-frequency" type="range" min="80" max="2000" step="10" value={frequency} onChange={(event) => setFrequency(Number(event.target.value))} className="w-full accent-[#C5A059]" />
        <div className="flex flex-wrap gap-2">
          {[120, 250, 300, 500, 1000, 2500].filter((value) => value <= 2000).map((value) => (
            <button key={value} onClick={() => setFrequency(value)} className="px-2.5 py-1.5 rounded-lg border border-[#E5E1DA] bg-[#F7F3F0] text-[10px] font-mono hover:border-[#C5A059]">{value} Hz</button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {([
          { id: 'bypass' as const, title: 'Bypass', detail: 'Reference' },
          { id: 'cut' as const, title: 'Cut −6 dB', detail: 'Reduce the band' },
          { id: 'boost' as const, title: 'Boost +4 dB', detail: 'Emphasize the band' }
        ]).map((option) => (
          <button key={option.id} onClick={() => audition(option.id)} aria-pressed={mode === option.id} className={`rounded-xl border p-4 text-left transition-all ${mode === option.id ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]' : 'bg-[#F7F3F0] text-[#4A453E] border-[#E5E1DA] hover:border-[#C5A059]'}`}>
            <span className="block text-sm font-bold">{option.title}</span>
            <span className={`block text-[10px] mt-1 ${mode === option.id ? 'text-[#C5A059]' : 'text-[#8B8378]'}`}>{option.detail}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F7F3F0] border border-[#E5E1DA] p-4">
        <div className="flex items-center gap-2 text-xs text-[#4A453E]" aria-live="polite">
          <Volume2 className="w-4 h-4 text-[#C5A059]" />
          <span>{lastPlayed}</span>
        </div>
        <button onClick={reset} className="px-3 py-2 rounded-lg border border-[#E5E1DA] bg-white text-xs font-bold flex items-center gap-1.5"><RotateCcw className="w-3.5 h-3.5" /> Reset</button>
      </div>

      <p className="text-[11px] text-[#8B8378] leading-relaxed">This is a learning oscillator, not a measurement of an imported track. Use it to hear how a parametric cut or boost changes a steady reference tone before applying the same listening idea to a real mix.</p>
    </section>
  );
};
