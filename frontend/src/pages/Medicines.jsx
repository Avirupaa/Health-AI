import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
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

const NOTE_COLORS = ['#fffde7', '#fce4ec', '#e8f5e9', '#e3f2fd', '#f3e5f5', '#fff3e0'];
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

  const inputStyle = { backgroundColor: '#fff', border: '1px solid #6B755555', color: '#3a3a2a', borderRadius: '6px', padding: '8px 12px', width: '100%', fontSize: '13px', outline: 'none', fontFamily: 'inherit' };

  return (
    <div className="min-h-screen pb-24 sm:pb-8" style={{ backgroundColor: '#FBEAD6' }}>
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold" style={{ color: '#6B7556', fontFamily: 'Georgia, serif' }}>Medicine List</h1>
            <p className="text-xs sm:text-sm mt-1" style={{ color: '#6B7556aa' }}>Track your daily medicines — {TODAY_LABEL}</p>
          </div>
          <button
            onClick={openAddModal}
            className="w-full sm:w-auto px-5 py-2.5 sm:py-2 rounded-lg text-sm font-semibold"
            style={{ backgroundColor: '#6B7556', color: '#FBEAD6', boxShadow: '0 2px 8px #6B755544' }}
          >
            + Add Medicine
          </button>
        </div>

        {meds.length === 0 ? (
          <div className="text-center py-16 sm:py-20">
            <div className="text-6xl mb-4">💊</div>
            <p style={{ color: '#6B7556aa' }}>No medicines added yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {meds.map((m, i) => {
              const taken = m.takenDates?.[today];
              const skipped = m.skippedDates?.[today];
              const noteBg = NOTE_COLORS[i % NOTE_COLORS.length];
              return (
                <div
                  key={m.id}
                  className="rounded-xl p-4 sm:p-5 flex flex-col gap-3"
                  style={{
                    backgroundColor: noteBg,
                    border: taken ? '1.5px solid #6B755688' : skipped ? '1.5px solid #d4a0a088' : '1.5px solid #e6c84a88',
                    boxShadow: '3px 4px 12px #6B755522',
                    fontFamily: 'Georgia, serif',
                    minHeight: '190px',
                    opacity: skipped ? 0.7 : 1,
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-lg">💊</span>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full font-semibold"
                      style={
                        taken ? { backgroundColor: '#eaf4ea', color: '#3a5230', border: '1px solid #6B7556' }
                        : skipped ? { backgroundColor: '#fdf0f0', color: '#8b3a3a', border: '1px solid #d4a0a0' }
                        : { backgroundColor: '#fffbe6', color: '#a07c00', border: '1px solid #e6c84a' }
                      }
                    >
                      {taken ? 'Taken' : skipped ? 'Skipped' : 'Pending'}
                    </span>
                  </div>

                  <div className="break-words">
                    <p className="font-bold text-base" style={{ color: '#3a3a2a' }}>{m.name}</p>
                    {m.dosage && <p className="text-sm" style={{ color: '#6B7556' }}>{m.dosage}</p>}
                    {m.time && <p className="text-sm" style={{ color: '#5a5a3a' }}>Time: {m.time}</p>}
                  </div>

                  {m.notes && (
                    <div className="text-sm italic break-words" style={{ color: '#7a7a5a', borderTop: '1px dashed #6B755533', paddingTop: '8px' }}>
                      "{m.notes}"
                    </div>
                  )}

                  <div className="flex gap-2 flex-wrap mt-auto pt-2" style={{ borderTop: '1px dashed #6B755533' }}>
                    {!taken && !skipped ? (
                      <>
                        <button
                          onClick={() => markTaken(m.id)}
                          className="text-xs px-3 py-1.5 rounded-lg font-medium hover:opacity-80"
                          style={{ backgroundColor: '#eaf4ea', color: '#3a5230', border: '1px solid #6B7556' }}
                        >
                          ✓ Taken
                        </button>
                        <button
                          onClick={() => markSkipped(m.id)}
                          className="text-xs px-3 py-1.5 rounded-lg font-medium hover:opacity-80"
                          style={{ backgroundColor: '#fdf0f0', color: '#8b3a3a', border: '1px solid #d4a0a0' }}
                        >
                          ✕ Skip
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => resetToday(m.id)}
                        className="text-xs px-3 py-1.5 rounded-lg font-medium hover:opacity-80"
                        style={{ backgroundColor: '#fffbe6', color: '#a07c00', border: '1px solid #e6c84a' }}
                      >
                        Undo
                      </button>
                    )}
                    <div className="flex gap-2 ml-auto">
                      <button
                        onClick={() => openEditModal(m)}
                        className="text-xs px-3 py-1.5 rounded-lg font-medium hover:opacity-80"
                        style={{ backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B755555' }}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteMed(m.id)}
                        className="text-xs px-3 py-1.5 rounded-lg font-medium hover:opacity-80"
                        style={{ backgroundColor: '#3a3a2a', color: '#fff', border: '1px solid #3a3a2a' }}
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
          className="fixed inset-0 flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto"
          style={{ backgroundColor: '#0005' }}
          onClick={e => { if (e.target === e.currentTarget) closeModal(); }}
        >
          <div className="rounded-2xl p-5 sm:p-7 w-full max-w-md max-h-[90vh] overflow-y-auto my-auto" style={{ backgroundColor: '#fffde7', border: '2px solid #e6c84a', boxShadow: '0 8px 32px #0003', fontFamily: 'Georgia, serif' }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold" style={{ color: '#6B7556' }}>
                {editingId ? 'Edit Medicine' : 'Add Medicine'}
              </h2>
              <button onClick={closeModal} style={{ color: '#6B7556aa', fontSize: '20px', lineHeight: 1 }}>×</button>
            </div>
            {formError && (
              <div className="text-sm p-3 rounded-lg mb-4" style={{ backgroundColor: '#fdf0f0', color: '#8b3a3a', border: '1px solid #d4a0a0' }}>{formError}</div>
            )}
            <form onSubmit={saveMed} className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1" style={{ color: '#6B7556' }}>Medicine Name</label>
                <input type="text" required placeholder="e.g. Paracetamol, Dolo 650" style={inputStyle} value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1" style={{ color: '#6B7556' }}>Dosage</label>
                  <input type="text" placeholder="e.g. 500mg, 1 tablet" style={inputStyle} value={form.dosage} onChange={e => setForm(p => ({ ...p, dosage: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1" style={{ color: '#6B7556' }}>Time</label>
                  <div className="flex gap-1.5 items-center">
                    <input
                      type="text"
                      placeholder="e.g. 8:00 AM"
                      style={inputStyle}
                      value={form.time}
                      onChange={e => setForm(p => ({ ...p, time: e.target.value }))}
                    />
                    <input
                      type="time"
                      aria-label="Pick medicine time"
                      title="Pick time"
                      className="shrink-0 rounded-md cursor-pointer"
                      style={{ backgroundColor: '#fff', border: '1px solid #6B755555', color: '#3a3a2a', padding: '7px 6px', fontSize: '12px', width: '38px' }}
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
                    className="text-xs px-2.5 py-1 rounded-full transition-colors"
                    style={{
                      backgroundColor: form.time === t ? '#6B7556' : '#FBEAD6',
                      color: form.time === t ? '#FBEAD6' : '#6B7556',
                      border: '1px solid #6B755555',
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1" style={{ color: '#6B7556' }}>Notes (optional)</label>
                <textarea rows={2} placeholder="e.g. Take after food" style={{ ...inputStyle, resize: 'none' }} value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
              </div>
              <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 mt-1">
                <button type="button" onClick={closeModal} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B755555' }}>
                  Cancel
                </button>
                <button type="submit" className="flex-1 py-2 rounded-lg text-sm font-semibold" style={{ backgroundColor: '#6B7556', color: '#FBEAD6' }}>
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
