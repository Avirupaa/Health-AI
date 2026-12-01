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

const QUICK_TIMES = ['8:00 AM', '1:00 PM', '8:00 PM', '10:00 PM'];
const TODAY_LABEL = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
const EMPTY_FORM = { name: '', dosage: '', time: '', notes: '' };

export default function Medicines() {
  const { user } = useAuth();
  const userId = user?._id || user?.id;
  const today = getTodayKey();
  const [meds, setMeds] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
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
    setForm(EMPTY_FORM);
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
    });
    setFormError('');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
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

    const timeCheck = validateTimeSlot(form.time, { required: false });
    if (!timeCheck.valid) {
      setFormError(timeCheck.message);
      return;
    }

    const notesCheck = validateMedicineNotes(form.notes);
    if (!notesCheck.valid) {
      setFormError(notesCheck.message);
      return;
    }

    setFormError('');

    if (editingId) {
      persist(
        meds.map(m => m.id === editingId
          ? {
              ...m,
              name: nameCheck.value,
              dosage: dosageCheck.value,
              time: timeCheck.value,
              notes: notesCheck.value,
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

  const takenCount = meds.filter(m => m.takenDates?.[today]).length;
  const progressPct = meds.length > 0 ? Math.round((takenCount / meds.length) * 100) : 0;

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
          <div className="card-surface rounded-2xl p-4 sm:p-5 mb-6">
            <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
              <span className="font-semibold text-[#3b422e]">Today's Adherence</span>
              <span className="font-semibold text-[#6B7556]">
                {takenCount} of {meds.length} taken ({progressPct}%)
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#FBEAD6] overflow-hidden border border-[#6B7556]/20">
              <div
                className="h-full rounded-full bg-[#6B7556] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {meds.length === 0 ? (
          <div className="card-surface rounded-3xl text-center py-14 sm:py-20 px-6">
            <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-3xl bg-[#FBEAD6] border border-[#6B7556]/25 mb-4">
              💊
            </div>
            <h2 className="font-display text-lg font-bold text-[#4a523b]">No medicines added yet</h2>
            <p className="text-sm text-[#6B7556]/85 mt-1">
              Add your daily medicines and track doses right from here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {meds.map((m) => {
              const taken = m.takenDates?.[today];
              const skipped = m.skippedDates?.[today];
              return (
                <div
                  key={m.id}
                  className={`card-surface rounded-2xl p-5 flex flex-col gap-3.5 transition-all hover:shadow-md ${
                    skipped ? 'opacity-75' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-9 h-9 rounded-xl bg-[#FBEAD6] border border-[#6B7556]/20 flex items-center justify-center text-lg">
                      💊
                    </div>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
                        taken
                          ? 'bg-[#eaf4ea] text-[#3a5230] border-[#6B7556]'
                          : skipped
                          ? 'bg-[#fdf0f0] text-[#8b3a3a] border-[#d4a0a0]'
                          : 'bg-[#fffbe6] text-[#a07c00] border-[#e6c84a]'
                      }`}
                    >
                      {taken ? 'Taken' : skipped ? 'Skipped' : 'Pending'}
                    </span>
                  </div>

                  <div className="break-words space-y-1.5">
                    <h3 className="font-display font-bold text-base text-[#3b422e]">{m.name}</h3>
                    <div className="flex flex-wrap gap-1.5">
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
                  {editingId ? 'Update dosage or schedule' : 'Add a medication to your daily list'}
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
