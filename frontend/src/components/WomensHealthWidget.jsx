import { useState } from 'react';

const CYCLE_EMOJIS = ['🌸', '🌺', '🌼', '🌻', '🌹'];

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
        <label className="block text-xs font-medium mb-1" style={{color: '#6B7556'}}>Last period start date</label>
        <input type="date" className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={{backgroundColor: '#FBEAD6', border: '1px solid #E5BCA9', color: '#6B7556'}} value={lastPeriod} onChange={e => setLastPeriod(e.target.value)} />
      </div>
      <div>
        <label className="block text-xs font-medium mb-1" style={{color: '#6B7556'}}>Cycle length (days)</label>
        <input type="number" min={21} max={45} className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={{backgroundColor: '#FBEAD6', border: '1px solid #E5BCA9', color: '#6B7556'}} value={cycleLength} onChange={e => setCycleLength(e.target.value)} />
      </div>
      <button onClick={calculate} className="w-full py-2 rounded-lg text-sm font-medium transition-colors" style={{backgroundColor: '#6B7556', color: '#FBEAD6'}}>
        Calculate
      </button>
      {result && (
        <div className="rounded-lg p-3 space-y-2 text-sm" style={{backgroundColor: '#FBEAD6', border: '1px solid #E5BCA9'}}>
          <div className="flex justify-between"><span style={{color: '#6B7556'}}>Day of cycle</span><span className="font-semibold" style={{color: '#6B7556'}}>Day {result.dayOfCycle}</span></div>
          <div className="flex justify-between"><span style={{color: '#6B7556'}}>Next period</span><span className="font-semibold" style={{color: '#6B7556'}}>{fmt(result.nextPeriod)}</span></div>
          <div className="flex justify-between"><span style={{color: '#6B7556'}}>Ovulation</span><span className="font-semibold" style={{color: '#6B7556'}}>{fmt(result.ovulation)}</span></div>
          <div className="flex flex-col gap-0.5"><span style={{color: '#6B7556'}}>Fertile window</span><span className="font-semibold" style={{color: '#6B7556'}}>{fmt(result.fertileStart)} – {fmt(result.ovulation)}</span></div>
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
        <label className="block text-xs font-medium mb-1" style={{color: '#6B7556'}}>First day of last period (LMP)</label>
        <input type="date" className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={{backgroundColor: '#FBEAD6', border: '1px solid #E5BCA9', color: '#6B7556'}} value={lmp} onChange={e => setLmp(e.target.value)} />
      </div>
      <button onClick={calculate} className="w-full py-2 rounded-lg text-sm font-medium transition-colors" style={{backgroundColor: '#6B7556', color: '#FBEAD6'}}>
        Calculate
      </button>
      {result && result.daysPregnant >= 0 && (
        <div className="rounded-lg p-3 space-y-2 text-sm" style={{backgroundColor: '#FBEAD6', border: '1px solid #E5BCA9'}}>
          <div className="flex justify-between"><span style={{color: '#6B7556'}}>Pregnancy</span><span className="font-semibold" style={{color: '#6B7556'}}>{result.weeksPregnant}w {result.daysExtra}d</span></div>
          <div className="flex justify-between"><span style={{color: '#6B7556'}}>Trimester</span><span className="font-semibold" style={{color: '#6B7556'}}>{result.trimester}</span></div>
          <div className="flex justify-between"><span style={{color: '#6B7556'}}>Due date</span><span className="font-semibold" style={{color: '#6B7556'}}>{fmt(result.due)}</span></div>
        </div>
      )}
    </div>
  );
}

export default function WomensHealthWidget() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('period');

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end">
      {open && (
        <div className="mb-3 rounded-2xl shadow-2xl w-[calc(100vw-2rem)] max-w-80 max-h-[75dvh] overflow-y-auto" style={{backgroundColor: '#E5BCA9', border: '1px solid #6B7556'}}>
          <div className="px-4 py-3 flex items-center justify-between rounded-t-2xl sticky top-0" style={{backgroundColor: '#6B7556'}}>
            <span className="font-semibold text-sm" style={{color: '#FBEAD6'}}>🌸 Women's Health</span>
            <button onClick={() => setOpen(false)} className="text-lg leading-none" style={{color: '#FBEAD6'}}>×</button>
          </div>
          <div className="flex" style={{borderBottom: '1px solid #6B755644'}}>
            {['period', 'pregnancy'].map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className="flex-1 py-2 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: tab === t ? '#FBEAD6' : 'transparent',
                  color: '#6B7556',
                  borderBottom: tab === t ? '2px solid #6B7556' : '2px solid transparent'
                }}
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
        className="w-12 h-12 sm:w-14 sm:h-14 rounded-full shadow-lg flex items-center justify-center text-xl sm:text-2xl transition-transform hover:scale-110"
        style={{backgroundColor: '#6B7556'}}
        title="Women's Health"
      >
        🌸
      </button>
    </div>
  );
}
