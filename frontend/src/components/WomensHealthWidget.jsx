import { useState } from 'react';

function PeriodTracker() {
  const [lastPeriod, setLastPeriod] = useState('');
  const [cycleLength, setCycleLength] = useState(28);
  const [result, setResult] = useState(null);

  const calculate = () => {
    if (!lastPeriod) return;
    const last = new Date(lastPeriod);
    const nextPeriod = new Date(last);
    nextPeriod.setDate(last.getDate() + Number(cycleLength));
    const ovulation = new Date(last);
    ovulation.setDate(last.getDate() + Number(cycleLength) - 14);
    const fertileStart = new Date(ovulation);
    fertileStart.setDate(ovulation.getDate() - 5);
    const today = new Date();
    const dayOfCycle = Math.floor((today - last) / (1000 * 60 * 60 * 24)) + 1;
    setResult({ nextPeriod, ovulation, fertileStart, dayOfCycle: Math.max(1, dayOfCycle) });
  };

  const fmt = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1">
          Last period start date
        </label>
        <input
          type="date"
          className="input-modern"
          value={lastPeriod}
          onChange={e => setLastPeriod(e.target.value)}
        />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1">
          Cycle length (days)
        </label>
        <input
          type="number"
          min={21}
          max={45}
          className="input-modern"
          value={cycleLength}
          onChange={e => setCycleLength(e.target.value)}
        />
      </div>
      <button
        onClick={calculate}
        className="w-full py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] transition-colors shadow-sm"
      >
        Calculate Cycle
      </button>
      {result && (
        <div className="rounded-xl p-3 space-y-2 text-xs bg-[#FBEAD6] border border-[#6B7556]/25">
          <div className="flex justify-between">
            <span className="text-[#6B7556]">Day of cycle</span>
            <span className="font-semibold text-[#3b422e]">Day {result.dayOfCycle}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6B7556]">Next period</span>
            <span className="font-semibold text-[#3b422e]">{fmt(result.nextPeriod)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6B7556]">Ovulation</span>
            <span className="font-semibold text-[#3b422e]">{fmt(result.ovulation)}</span>
          </div>
          <div className="flex flex-col gap-0.5 pt-1 border-t border-[#6B7556]/20">
            <span className="text-[#6B7556]">Fertile window</span>
            <span className="font-semibold text-[#3b422e]">{fmt(result.fertileStart)} – {fmt(result.ovulation)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function PregnancyTracker() {
  const [lmp, setLmp] = useState('');
  const [result, setResult] = useState(null);

  const calculate = () => {
    if (!lmp) return;
    const last = new Date(lmp);
    const due = new Date(last);
    due.setDate(last.getDate() + 280);
    const today = new Date();
    const daysPregnant = Math.floor((today - last) / (1000 * 60 * 60 * 24));
    const weeksPregnant = Math.floor(daysPregnant / 7);
    const daysExtra = daysPregnant % 7;
    const trimester = weeksPregnant < 13 ? '1st' : weeksPregnant < 27 ? '2nd' : '3rd';
    setResult({ due, weeksPregnant, daysExtra, trimester, daysPregnant });
  };

  const fmt = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1">
          First day of last period (LMP)
        </label>
        <input
          type="date"
          className="input-modern"
          value={lmp}
          onChange={e => setLmp(e.target.value)}
        />
      </div>
      <button
        onClick={calculate}
        className="w-full py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] transition-colors shadow-sm"
      >
        Calculate Timeline
      </button>
      {result && result.daysPregnant >= 0 && (
        <div className="rounded-xl p-3 space-y-2 text-xs bg-[#FBEAD6] border border-[#6B7556]/25">
          <div className="flex justify-between">
            <span className="text-[#6B7556]">Pregnancy</span>
            <span className="font-semibold text-[#3b422e]">{result.weeksPregnant}w {result.daysExtra}d</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6B7556]">Trimester</span>
            <span className="font-semibold text-[#3b422e]">{result.trimester}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6B7556]">Estimated due date</span>
            <span className="font-semibold text-[#3b422e]">{fmt(result.due)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function WomensHealthWidget() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('period');

  return (
    <div className="fixed bottom-3 right-3 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end">
      {open && (
        <div className="mb-3 rounded-2xl shadow-2xl w-[calc(100vw-1.5rem)] max-w-80 max-h-[75dvh] overflow-y-auto bg-[#E5BCA9] border border-[#6B7556]">
          <div className="px-4 py-3 flex items-center justify-between rounded-t-2xl sticky top-0 bg-[#6B7556] text-[#FBEAD6]">
            <div className="flex items-center gap-2">
              <span className="text-base">🌸</span>
              <span className="font-display font-semibold text-sm">Women's Health</span>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/15 text-lg leading-none transition-colors"
              aria-label="Close Women's Health widget"
            >
              ×
            </button>
          </div>
          <div className="p-2 bg-[#d9ad99]/50 border-b border-[#6B7556]/25 grid grid-cols-2 gap-1.5">
            {['period', 'pregnancy'].map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  tab === t
                    ? 'bg-[#FBEAD6] text-[#4a523b] shadow-sm'
                    : 'text-[#4a523b]/80 hover:text-[#3b422e]'
                }`}
              >
                {t === 'period' ? '🩸 Period' : '🤰 Pregnancy'}
              </button>
            ))}
          </div>
          <div className="p-4">
            {tab === 'period' ? <PeriodTracker /> : <PregnancyTracker />}
          </div>
        </div>
      )}
      <button
        onClick={() => setOpen(p => !p)}
        className="w-12 h-12 sm:w-14 sm:h-14 rounded-full shadow-lg flex items-center justify-center text-xl sm:text-2xl transition-all hover:scale-105 active:scale-95 bg-[#6B7556] border border-[#FBEAD6]/30"
        title="Women's Health"
        aria-label="Toggle Women's Health tracker"
      >
        🌸
      </button>
    </div>
  );
}
