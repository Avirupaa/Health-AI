import { useEffect, useState } from 'react';
import api from '../lib/api';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/useAuth';
import { format24hTo12h, validateAppointmentReason, validatePersonName, validateTimeSlot } from '../utils/validation';

const STATUS_STYLE = {
  pending:   'bg-[#fffbe6] text-[#a07c00] border-[#e6c84a]',
  confirmed: 'bg-[#eaf4ea] text-[#3a5230] border-[#6B7556]',
  completed: 'bg-[#e8f0fb] text-[#2a4a80] border-[#7a9fd4]',
  cancelled: 'bg-[#fdf0f0] text-[#8b3a3a] border-[#d4a0a0]',
};

const REPEAT_OPTIONS = [
  { value: 'none', label: 'One-time' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

const REPEAT_LABEL = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
};

const QUICK_SLOTS = ['9:00 AM', '10:30 AM', '2:00 PM', '4:30 PM', '10:00 AM - 10:30 AM'];

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function Appointments() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    doctorName: '',
    appointmentDate: '',
    timeSlot: '',
    reason: '',
    repeatFrequency: 'none',
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchAppointments = () => api.get('/appointments').then(r => setAppointments(r.data.appointments));

  useEffect(() => { fetchAppointments().finally(() => setLoading(false)); }, [user]);

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleBook = async (e) => {
    e.preventDefault();
    const nameLabel = user?.role === 'doctor' ? 'Patient name' : 'Doctor name';
    const nameCheck = validatePersonName(form.doctorName, nameLabel);
    if (!nameCheck.valid) {
      setFormError(nameCheck.message);
      return;
    }

    if (!form.appointmentDate) {
      setFormError('Please select an appointment date.');
      return;
    }
    const [y, m, d] = form.appointmentDate.split('-').map(Number);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const picked = new Date(y, m - 1, d);
    if (isNaN(picked.getTime()) || picked < today) {
      setFormError('Appointment date must be today or in the future.');
      return;
    }

    const timeCheck = validateTimeSlot(form.timeSlot, { required: true });
    if (!timeCheck.valid) {
      setFormError(timeCheck.message);
      return;
    }

    const reasonCheck = validateAppointmentReason(form.reason);
    if (!reasonCheck.valid) {
      setFormError(reasonCheck.message);
      return;
    }

    setFormError('');
    setSubmitting(true);
    setError('');
    try {
      const payload = user?.role === 'doctor'
        ? {
            patientName: nameCheck.value,
            doctorName: user?.name || nameCheck.value,
            appointmentDate: form.appointmentDate,
            timeSlot: timeCheck.value,
            reason: reasonCheck.value,
            repeatFrequency: form.repeatFrequency,
          }
        : {
            doctorName: nameCheck.value,
            appointmentDate: form.appointmentDate,
            timeSlot: timeCheck.value,
            reason: reasonCheck.value,
            repeatFrequency: form.repeatFrequency,
          };

      await api.post('/appointments', payload);
      await fetchAppointments();
      setShowModal(false);
      setForm({ doctorName: '', appointmentDate: '', timeSlot: '', reason: '', repeatFrequency: 'none' });
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      const { data } = await api.patch(`/appointments/${id}/status`, { status });
      setAppointments(p => {
        const updated = p.map(a => a._id === id ? { ...a, ...data.appointment, patientId: a.patientId } : a);
        if (data.nextAppointment) {
          return [...updated, data.nextAppointment].sort(
            (a, b) => new Date(a.appointmentDate) - new Date(b.appointmentDate)
          );
        }
        return updated;
      });
    } catch (err) { alert(err.response?.data?.message || 'Update failed'); }
  };

  const deleteAppointment = async (id) => {
    try {
      await api.delete(`/appointments/${id}`);
      setAppointments(p => p.filter(a => a._id !== id));
    } catch (err) { alert(err.response?.data?.message || 'Delete failed'); }
  };

  return (
    <div className="app-canvas pb-24 sm:pb-10">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-9">

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#6B7556]">
              Appointments
            </h1>
            <p className="text-sm text-[#6B7556]/85 mt-1">
              {user?.role === 'patient' ? 'Your scheduled appointments' : 'Patient appointments to manage'}
            </p>
          </div>
          <button
            onClick={() => { setFormError(''); setError(''); setShowModal(true); }}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] transition-colors shadow-sm"
          >
            + New Appointment
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map(n => (
              <div key={n} className="card-surface rounded-2xl p-5 animate-pulse space-y-3">
                <div className="h-4 bg-[#FBEAD6]/70 rounded w-1/3" />
                <div className="h-5 bg-[#FBEAD6]/50 rounded w-2/3" />
                <div className="h-12 bg-[#FBEAD6]/40 rounded" />
              </div>
            ))}
          </div>
        ) : appointments.length === 0 ? (
          <div className="card-surface rounded-3xl text-center py-14 sm:py-20 px-6">
            <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-3xl bg-[#FBEAD6] border border-[#6B7556]/25 mb-4">
              📝
            </div>
            <h2 className="font-display text-lg font-bold text-[#4a523b]">No appointments yet</h2>
            <p className="text-sm text-[#6B7556]/85 mt-1">
              Schedule a new appointment to keep your visits organized.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {appointments.map((a) => {
              const badgeCls = STATUS_STYLE[a.status] || STATUS_STYLE.pending;
              const personTitle = user?.role === 'doctor'
                ? (a.patientName || a.patientId?.name || a.doctorName)
                : (a.doctorName?.startsWith('Dr') ? a.doctorName : `Dr. ${a.doctorName}`);
              const repeatLabel = a.repeatFrequency && a.repeatFrequency !== 'none'
                ? REPEAT_LABEL[a.repeatFrequency]
                : null;

              return (
                <div
                  key={a._id}
                  className="card-surface rounded-2xl p-5 flex flex-col gap-3.5 transition-all hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-[#FBEAD6] text-[#6B7556] border border-[#6B7556]/20 flex items-center justify-center text-sm shrink-0">
                        {user?.role === 'doctor' ? '👤' : '🩺'}
                      </span>
                      <span className="text-xs font-medium text-[#4a523b]">
                        {user?.role === 'doctor' ? 'Patient' : 'Consultation'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {repeatLabel && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold bg-[#FBEAD6] text-[#6B7556] border border-[#6B7556]/30">
                          🔁 {repeatLabel}
                        </span>
                      )}
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border capitalize ${badgeCls}`}>
                        {a.status}
                      </span>
                    </div>
                  </div>

                  <div className="break-words">
                    <h3 className="font-display font-bold text-base text-[#3b422e]">{personTitle}</h3>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs text-[#4a523b]">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FBEAD6] border border-[#6B7556]/20">
                      📅 {new Date(a.appointmentDate).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FBEAD6] border border-[#6B7556]/20">
                      🕒 {a.timeSlot}
                    </span>
                  </div>

                  <div className="text-sm text-[#4a523b] bg-[#FBEAD6]/75 rounded-xl p-3 border border-[#6B7556]/20 break-words">
                    "{a.reason}"
                  </div>

                  <div className="flex gap-2 flex-wrap mt-auto pt-2 border-t border-[#6B7556]/20">
                    <button
                      onClick={() => updateStatus(a._id, 'cancelled')}
                      disabled={a.status === 'cancelled' || a.status === 'completed'}
                      className="text-xs px-3 py-1.5 rounded-lg font-semibold bg-[#fdf0f0] text-[#8b3a3a] border border-[#d4a0a0] hover:opacity-85 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Cancelled
                    </button>
                    <button
                      onClick={() => updateStatus(a._id, 'completed')}
                      disabled={a.status === 'cancelled' || a.status === 'completed'}
                      className="text-xs px-3 py-1.5 rounded-lg font-semibold bg-[#e8f0fb] text-[#2a4a80] border border-[#7a9fd4] hover:opacity-85 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Completed
                    </button>
                    <button
                      onClick={() => deleteAppointment(a._id)}
                      className="text-xs px-3 py-1.5 rounded-lg font-semibold ml-auto bg-[#3b422e] text-[#FBEAD6] hover:opacity-85 transition-opacity"
                    >
                      Delete
                    </button>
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
          onClick={e => { if (e.target === e.currentTarget) { setShowModal(false); setFormError(''); } }}
        >
          <div className="card-surface rounded-3xl p-4 sm:p-7 w-full max-w-md max-h-[92dvh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-display text-lg font-bold text-[#3b422e]">New Appointment</h2>
                <p className="text-xs text-[#6B7556]/85 mt-0.5">Schedule a consultation slot</p>
              </div>
              <button
                onClick={() => { setShowModal(false); setFormError(''); }}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#4a523b] hover:bg-[#FBEAD6] text-lg leading-none transition-colors"
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            {(formError || error) && (
              <div className="text-sm p-3.5 rounded-xl mb-4 bg-[#fdf0f0] text-[#8b3a3a] border border-[#d4a0a0]">
                {formError || error}
              </div>
            )}

            <form onSubmit={handleBook} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                  {user?.role === 'doctor' ? 'Patient Name' : 'Doctor Name'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={user?.role === 'doctor' ? 'Enter patient name...' : 'e.g. Dr. Sarah Jenkins'}
                  className="input-modern"
                  value={form.doctorName}
                  onChange={set('doctorName')}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    min={getTodayDateString()}
                    className="input-modern"
                    value={form.appointmentDate}
                    onChange={set('appointmentDate')}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                    Time Slot
                  </label>
                  <div className="flex gap-1.5 items-center">
                    <input
                      type="text"
                      required
                      placeholder="e.g. 10:30 AM"
                      className="input-modern flex-1 min-w-0"
                      value={form.timeSlot}
                      onChange={set('timeSlot')}
                    />
                    <input
                      type="time"
                      aria-label="Pick appointment time"
                      title="Pick time"
                      className="shrink-0 rounded-xl border border-[#6B7556]/35 bg-[#FBEAD6] text-[#4a523b] cursor-pointer"
                      style={{ padding: '8px 6px', fontSize: '12px', width: '40px' }}
                      onChange={e => {
                        const formatted = format24hTo12h(e.target.value);
                        if (formatted) setForm(p => ({ ...p, timeSlot: formatted }));
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_SLOTS.map(slot => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setForm(p => ({ ...p, timeSlot: slot }))}
                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                      form.timeSlot === slot
                        ? 'bg-[#6B7556] text-[#FBEAD6] border-[#6B7556]'
                        : 'bg-[#FBEAD6] text-[#6B7556] border-[#6B7556]/30 hover:bg-[#fff5ea]'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                  Repeat Schedule
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#FBEAD6]/75 border border-[#6B7556]/25">
                  {REPEAT_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setForm(p => ({ ...p, repeatFrequency: opt.value }))}
                      className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all ${
                        form.repeatFrequency === opt.value
                          ? 'bg-[#6B7556] text-[#FBEAD6] shadow-sm'
                          : 'text-[#4a523b] hover:bg-[#FBEAD6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {form.repeatFrequency !== 'none' && (
                  <p className="text-[11px] text-[#6B7556] mt-1.5">
                    Automatically schedules the next {form.repeatFrequency} appointment when marked Completed.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                  Reason
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Reason for visit (e.g. Routine checkup)..."
                  className="input-modern resize-none"
                  value={form.reason}
                  onChange={set('reason')}
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 mt-1">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setFormError(''); }}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium bg-[#FBEAD6] text-[#6B7556] border border-[#6B7556]/30 hover:bg-[#fff5ea] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] disabled:opacity-50 transition-colors shadow-sm"
                >
                  {submitting ? 'Booking...' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
