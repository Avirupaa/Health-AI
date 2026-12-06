import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/useAuth';
import {
  format24hTo12h,
  validateDosage,
  validateMedicineName,
  validateMedicineNotes,
  validateTimeSlot,
} from '../utils/validation';

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getKey(userId) { return `medicines_${userId}`; }

function loadMeds(userId) {
  if (!userId) return [];
  try { return JSON.parse(localStorage.getItem(getKey(userId))) || []; }
  catch { return []; }
}

function saveMeds(userId, meds) {
  if (!userId) return;
  localStorage.setItem(getKey(userId), JSON.stringify(meds));
}

const WEEKDAYS = [
  { value: 0, short: 'Sun' },
  { value: 1, short: 'Mon' },
  { value: 2, short: 'Tue' },
  { value: 3, short: 'Wed' },
  { value: 4, short: 'Thu' },
  { value: 5, short: 'Fri' },
  { value: 6, short: 'Sat' },
];

const FREQUENCY_OPTIONS = [
  { value: 'once', label: 'One-time' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

const FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'due', label: 'Due Today' },
  { value: 'once', label: 'One-time' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

const QUICK_TIMES = ['8:00 AM', '1:00 PM', '8:00 PM', '10:00 PM'];
const TODAY_DATE = new Date();
const TODAY_LABEL = TODAY_DATE.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
const DEFAULT_WEEKDAY = TODAY_DATE.getDay();
const DEFAULT_MONTHDAY = TODAY_DATE.getDate();

function createEmptyForm() {
  return {
    name: '',
    dosage: '',
    time: '',
    notes: '',
    frequency: 'daily',
    onceDate: getTodayKey(),
    daysOfWeek: [DEFAULT_WEEKDAY],
    dayOfMonth: DEFAULT_MONTHDAY,
  };
}

function isMedicineDueToday(med, dateObj = new Date()) {
  const freq = med.frequency || 'daily';
  if (freq === 'once') {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    const targetKey = med.onceDate || `${y}-${m}-${d}`;
    return targetKey === `${y}-${m}-${d}`;
  }
  if (freq === 'daily') return true;
  if (freq === 'weekly') {
    const days = Array.isArray(med.daysOfWeek) && med.daysOfWeek.length > 0
      ? med.daysOfWeek
      : [DEFAULT_WEEKDAY];
    return days.includes(dateObj.getDay());
  }
  if (freq === 'monthly') {
    const target = Number(med.dayOfMonth) || DEFAULT_MONTHDAY;
    const daysInMonth = new Date(dateObj.getFullYear(), dateObj.getMonth() + 1, 0).getDate();
    return dateObj.getDate() === Math.min(target, daysInMonth);
  }
  return true;
}

function formatFrequencyLabel(med) {
  const freq = med.frequency || 'daily';
  if (freq === 'once') {
    if (med.onceDate && /^\d{4}-\d{2}-\d{2}$/.test(med.onceDate)) {
      const [y, m, d] = med.onceDate.split('-').map(Number);
      const formatted = new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return `One-time · ${formatted}`;
    }
    return 'One-time';
  }
  if (freq === 'daily') return 'Daily';
  if (freq === 'weekly') {
    const days = Array.isArray(med.daysOfWeek) && med.daysOfWeek.length > 0
      ? [...med.daysOfWeek].sort((a, b) => a - b).map(d => WEEKDAYS[d]?.short).filter(Boolean)
      : [WEEKDAYS[DEFAULT_WEEKDAY]?.short];
    return `Weekly · ${days.join(', ')}`;
  }
  if (freq === 'monthly') {
    const day = Number(med.dayOfMonth) || DEFAULT_MONTHDAY;
    return `Monthly · Day ${day}`;
  }
  return 'Daily';
}

export default function Medicines() {
  const { user } = useAuth();
  const userId = user?._id || user?.id;
  const today = getTodayKey();
  const [meds, setMeds] = useState([]);
  const [filter, setFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(createEmptyForm);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (userId) setMeds(loadMeds(userId));
  }, [userId]);

  const persist = (updated) => {
    setMeds(updated);
    saveMeds(userId, updated);
  };

  const openAddModal = () => {
    setEditingId(null);
    setForm(createEmptyForm());
    setFormError('');
    setShowModal(true);
  };

  const openEditModal = (med) => {
    setEditingId(med.id);
    setForm({
      name: med.name || '',
      dosage: med.dosage || '',
      time: med.time || '',
      notes: med.notes || '',
      frequency: med.frequency || 'daily',
      onceDate: med.onceDate || getTodayKey(),
      daysOfWeek: Array.isArray(med.daysOfWeek) && med.daysOfWeek.length > 0
        ? med.daysOfWeek
        : [DEFAULT_WEEKDAY],
      dayOfMonth: Number(med.dayOfMonth) || DEFAULT_MONTHDAY,
    });
    setFormError('');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(createEmptyForm());
    setFormError('');
  };

  const toggleWeekday = (dayVal) => {
    setForm(p => {
      const exists = p.daysOfWeek.includes(dayVal);
      if (exists && p.daysOfWeek.length === 1) return p; // keep at least one day
      const next = exists
        ? p.daysOfWeek.filter(d => d !== dayVal)
        : [...p.daysOfWeek, dayVal];
      return { ...p, daysOfWeek: next };
    });
  };

  const saveMed = (e) => {
    e.preventDefault();
    const nameCheck = validateMedicineName(form.name);
    if (!nameCheck.valid) {
      setFormError(nameCheck.message);
      return;
    }

    const dosageCheck = validateDosage(form.dosage);
    if (!dosageCheck.valid) {
      setFormError(dosageCheck.message);
      return;
    }

    const timeCheck = validateTimeSlot(form.time, { required: true });
    if (!timeCheck.valid) {
      setFormError(timeCheck.message);
      return;
    }

    const notesCheck = validateMedicineNotes(form.notes);
    if (!notesCheck.valid) {
      setFormError(notesCheck.message);
      return;
    }

    if (form.frequency === 'once' && !form.onceDate) {
      setFormError('Please select a date for this one-time medicine.');
      return;
    }

    if (form.frequency === 'weekly' && (!form.daysOfWeek || form.daysOfWeek.length === 0)) {
      setFormError('Select at least one day of the week.');
      return;
    }

    const parsedDayOfMonth = Number(form.dayOfMonth);
    if (form.frequency === 'monthly' && (!Number.isInteger(parsedDayOfMonth) || parsedDayOfMonth < 1 || parsedDayOfMonth > 31)) {
      setFormError('Select a valid day of the month (1–31).');
      return;
    }

    setFormError('');

    const scheduleFields = {
      frequency: form.frequency,
      onceDate: form.frequency === 'once' ? form.onceDate : null,
      daysOfWeek: form.frequency === 'weekly' ? [...form.daysOfWeek].sort((a, b) => a - b) : [],
      dayOfMonth: form.frequency === 'monthly' ? parsedDayOfMonth : null,
    };

    if (editingId) {
      persist(
        meds.map(m => m.id === editingId
          ? {
              ...m,
              name: nameCheck.value,
              dosage: dosageCheck.value,
              time: timeCheck.value,
              notes: notesCheck.value,
              ...scheduleFields,
            }
          : m
        )
      );
    } else {
      const newMed = {
        id: Date.now().toString(),
        name: nameCheck.value,
        dosage: dosageCheck.value,
        time: timeCheck.value,
        notes: notesCheck.value,
        ...scheduleFields,
        takenDates: {},
        skippedDates: {},
      };
      persist([...meds, newMed]);
    }

    closeModal();
  };

  const markTaken = (id) => {
    persist(meds.map(m => m.id === id
      ? { ...m, takenDates: { ...m.takenDates, [today]: true }, skippedDates: { ...m.skippedDates, [today]: false } }
      : m
    ));
  };

  const markSkipped = (id) => {
    persist(meds.map(m => m.id === id
      ? { ...m, skippedDates: { ...m.skippedDates, [today]: true }, takenDates: { ...m.takenDates, [today]: false } }
      : m
    ));
  };

  const resetToday = (id) => {
    persist(meds.map(m => m.id === id
      ? { ...m, takenDates: { ...m.takenDates, [today]: false }, skippedDates: { ...m.skippedDates, [today]: false } }
      : m
    ));
  };

  const deleteMed = (id) => persist(meds.filter(m => m.id !== id));

  const dueTodayMeds = meds.filter(m => isMedicineDueToday(m));
  const takenDueCount = dueTodayMeds.filter(m => m.takenDates?.[today]).length;
  const progressPct = dueTodayMeds.length > 0 ? Math.round((takenDueCount / dueTodayMeds.length) * 100) : 0;

  const visibleMeds = meds.filter(m => {
    const freq = m.frequency || 'daily';
    if (filter === 'due') return isMedicineDueToday(m);
    if (filter === 'once' || filter === 'daily' || filter === 'weekly' || filter === 'monthly') return freq === filter;
    return true;
  });

  return (
    <div className="app-canvas pb-24 sm:pb-10">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-9">

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#6B7556]">
              Medicine List
            </h1>
            <p className="text-sm text-[#6B7556]/85 mt-1">{TODAY_LABEL}</p>
          </div>
          <button
            onClick={openAddModal}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] transition-colors shadow-sm"
          >
            + Add Medicine
          </button>
        </div>

        {meds.length > 0 && (
          <>
            <div className="card-surface rounded-2xl p-4 sm:p-5 mb-4">
              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm mb-2">
                <span className="font-semibold text-[#3b422e]">Today's Adherence</span>
                <span className="font-semibold text-[#6B7556]">
                  {dueTodayMeds.length > 0
                    ? `${takenDueCount} of ${dueTodayMeds.length} due today taken (${progressPct}%)`
                    : 'No doses scheduled today'}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#FBEAD6] overflow-hidden border border-[#6B7556]/20">
                <div
                  className="h-full rounded-full bg-[#6B7556] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-6">
              {FILTER_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFilter(opt.value)}
                  className={`text-xs px-3 py-1.5 rounded-full font-semibold border transition-colors ${
                    filter === opt.value
                      ? 'bg-[#6B7556] text-[#FBEAD6] border-[#6B7556]'
                      : 'bg-[#E5BCA9] text-[#4a523b] border-[#6B7556]/25 hover:bg-[#FBEAD6]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </>
        )}

        {meds.length === 0 ? (
          <div className="card-surface rounded-3xl text-center py-14 sm:py-20 px-6">
            <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-3xl bg-[#FBEAD6] border border-[#6B7556]/25 mb-4">
              💊
            </div>
            <h2 className="font-display text-lg font-bold text-[#4a523b]">No medicines added yet</h2>
            <p className="text-sm text-[#6B7556]/85 mt-1">
              Set daily, weekly, or monthly schedules so you don't have to re-add medicines.
            </p>
          </div>
        ) : visibleMeds.length === 0 ? (
          <div className="card-surface rounded-3xl text-center py-12 px-6">
            <p className="text-sm font-medium text-[#4a523b]">No medicines match this schedule filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleMeds.map((m) => {
              const taken = m.takenDates?.[today];
              const skipped = m.skippedDates?.[today];
              const dueToday = isMedicineDueToday(m);
              const freqLabel = formatFrequencyLabel(m);
              return (
                <div
                  key={m.id}
                  className={`card-surface rounded-2xl p-5 flex flex-col gap-3.5 transition-all hover:shadow-md ${
                    skipped ? 'opacity-75' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-9 h-9 rounded-xl bg-[#FBEAD6] border border-[#6B7556]/20 flex items-center justify-center text-lg shrink-0">
                      💊
                    </div>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
                        taken
                          ? 'bg-[#eaf4ea] text-[#3a5230] border-[#6B7556]'
                          : skipped
                          ? 'bg-[#fdf0f0] text-[#8b3a3a] border-[#d4a0a0]'
                          : dueToday
                          ? 'bg-[#fffbe6] text-[#a07c00] border-[#e6c84a]'
                          : 'bg-[#FBEAD6] text-[#6B7556] border-[#6B7556]/30'
                      }`}
                    >
                      {taken ? 'Taken' : skipped ? 'Skipped' : dueToday ? 'Pending' : 'Not due today'}
                    </span>
                  </div>

                  <div className="break-words space-y-1.5">
                    <h3 className="font-display font-bold text-base text-[#3b422e]">{m.name}</h3>
                    <div className="flex flex-wrap gap-1.5">
                      <span className="text-xs px-2.5 py-0.5 rounded-lg bg-[#FBEAD6] text-[#6B7556] border border-[#6B7556]/25 font-semibold">
                        🔁 {freqLabel}
                      </span>
                      {m.dosage && (
                        <span className="text-xs px-2.5 py-0.5 rounded-lg bg-[#6B7556] text-[#FBEAD6] font-medium">
                          {m.dosage}
                        </span>
                      )}
                      {m.time && (
                        <span className="text-xs px-2.5 py-0.5 rounded-lg bg-[#FBEAD6] text-[#4a523b] border border-[#6B7556]/20">
                          🕒 {m.time}
                        </span>
                      )}
                    </div>
                  </div>

                  {m.notes && (
                    <div className="text-sm text-[#4a523b] bg-[#FBEAD6]/75 rounded-xl p-3 border border-[#6B7556]/20 break-words">
                      "{m.notes}"
                    </div>
                  )}

                  <div className="flex gap-2 flex-wrap mt-auto pt-2.5 border-t border-[#6B7556]/20">
                    {!taken && !skipped ? (
                      <>
                        <button
                          onClick={() => markTaken(m.id)}
                          className="text-xs px-3 py-1.5 rounded-lg font-semibold bg-[#eaf4ea] text-[#3a5230] border border-[#6B7556] hover:opacity-85 transition-opacity"
                        >
                          ✓ Taken
                        </button>
                        <button
                          onClick={() => markSkipped(m.id)}
                          className="text-xs px-3 py-1.5 rounded-lg font-semibold bg-[#fdf0f0] text-[#8b3a3a] border border-[#d4a0a0] hover:opacity-85 transition-opacity"
                        >
                          ✕ Skip
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => resetToday(m.id)}
                        className="text-xs px-3 py-1.5 rounded-lg font-semibold bg-[#fffbe6] text-[#a07c00] border border-[#e6c84a] hover:opacity-85 transition-opacity"
                      >
                        Undo
                      </button>
                    )}
                    <div className="flex gap-2 ml-auto">
                      <button
                        onClick={() => openEditModal(m)}
                        className="text-xs px-3 py-1.5 rounded-lg font-semibold bg-[#FBEAD6] text-[#6B7556] border border-[#6B7556]/35 hover:bg-[#fff5ea] transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteMed(m.id)}
                        className="text-xs px-3 py-1.5 rounded-lg font-semibold bg-[#3b422e] text-[#FBEAD6] hover:opacity-85 transition-opacity"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showModal && (
        <div
          className="fixed inset-0 flex items-start sm:items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto backdrop-blur-sm bg-black/40"
          onClick={e => { if (e.target === e.currentTarget) closeModal(); }}
        >
          <div className="card-surface rounded-3xl p-4 sm:p-7 w-full max-w-md max-h-[92dvh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-display text-lg font-bold text-[#3b422e]">
                  {editingId ? 'Edit Medicine' : 'Add Medicine'}
                </h2>
                <p className="text-xs text-[#6B7556]/85 mt-0.5">
                  {editingId ? 'Update dosage or repeat schedule' : 'Set a daily, weekly, or monthly schedule'}
                </p>
              </div>
              <button
                onClick={closeModal}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#4a523b] hover:bg-[#FBEAD6] text-lg leading-none transition-colors"
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            {formError && (
              <div className="text-sm p-3.5 rounded-xl mb-4 bg-[#fdf0f0] text-[#8b3a3a] border border-[#d4a0a0]">
                {formError}
              </div>
            )}

            <form onSubmit={saveMed} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                  Medicine Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Paracetamol, Dolo 650"
                  className="input-modern"
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                    Dosage
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 500mg, 1 tablet"
                    className="input-modern"
                    value={form.dosage}
                    onChange={e => setForm(p => ({ ...p, dosage: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                    Time
                  </label>
                  <div className="flex gap-1.5 items-center">
                    <input
                      type="text"
                      required
                      placeholder="e.g. 8:00 AM"
                      className="input-modern flex-1 min-w-0"
                      value={form.time}
                      onChange={e => setForm(p => ({ ...p, time: e.target.value }))}
                    />
                    <input
                      type="time"
                      aria-label="Pick medicine time"
                      title="Pick time"
                      className="shrink-0 rounded-xl border border-[#6B7556]/35 bg-[#FBEAD6] text-[#4a523b] cursor-pointer"
                      style={{ padding: '8px 6px', fontSize: '12px', width: '40px' }}
                      onChange={e => {
                        const formatted = format24hTo12h(e.target.value);
                        if (formatted) setForm(p => ({ ...p, time: formatted }));
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_TIMES.map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm(p => ({ ...p, time: t }))}
                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                      form.time === t
                        ? 'bg-[#6B7556] text-[#FBEAD6] border-[#6B7556]'
                        : 'bg-[#FBEAD6] text-[#6B7556] border-[#6B7556]/30 hover:bg-[#fff5ea]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {/* Repeat Schedule: One-time / Daily / Weekly / Monthly */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                  Repeat Schedule
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#FBEAD6]/75 border border-[#6B7556]/25">
                  {FREQUENCY_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setForm(p => ({ ...p, frequency: opt.value }))}
                      className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all ${
                        form.frequency === opt.value
                          ? 'bg-[#6B7556] text-[#FBEAD6] shadow-sm'
                          : 'text-[#4a523b] hover:bg-[#FBEAD6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {form.frequency === 'once' && (
                  <div className="mt-2.5">
                    <label className="block text-[11px] font-medium text-[#4a523b] mb-1">
                      Scheduled date
                    </label>
                    <input
                      type="date"
                      className="input-modern"
                      value={form.onceDate}
                      onChange={e => setForm(p => ({ ...p, onceDate: e.target.value }))}
                    />
                  </div>
                )}

                {form.frequency === 'weekly' && (
                  <div className="mt-2.5">
                    <p className="text-[11px] font-medium text-[#4a523b] mb-1.5">Select day(s) of the week:</p>
                    <div className="grid grid-cols-7 gap-1">
                      {WEEKDAYS.map(day => {
                        const selected = form.daysOfWeek.includes(day.value);
                        return (
                          <button
                            key={day.value}
                            type="button"
                            onClick={() => toggleWeekday(day.value)}
                            className={`py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                              selected
                                ? 'bg-[#6B7556] text-[#FBEAD6] border-[#6B7556]'
                                : 'bg-[#FBEAD6] text-[#4a523b] border-[#6B7556]/25 hover:bg-[#fff5ea]'
                            }`}
                          >
                            {day.short}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {form.frequency === 'monthly' && (
                  <div className="mt-2.5">
                    <label className="block text-[11px] font-medium text-[#4a523b] mb-1">
                      Day of every month (1–31)
                    </label>
                    <select
                      className="input-modern"
                      value={form.dayOfMonth}
                      onChange={e => setForm(p => ({ ...p, dayOfMonth: Number(e.target.value) }))}
                    >
                      {Array.from({ length: 31 }, (_, idx) => idx + 1).map(dayNum => (
                        <option key={dayNum} value={dayNum}>
                          Day {dayNum} of every month
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                  Notes (optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Take after food"
                  className="input-modern resize-none"
                  value={form.notes}
                  onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 mt-1">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium bg-[#FBEAD6] text-[#6B7556] border border-[#6B7556]/30 hover:bg-[#fff5ea] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] transition-colors shadow-sm"
                >
                  {editingId ? 'Save Changes' : 'Add Medicine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
