import { useEffect, useState } from 'react';
import api from '../lib/api';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { format24hTo12h, validateAppointmentReason, validatePersonName, validateTimeSlot } from '../utils/validation';

const STATUS_COLOR = {
  pending:   { bg: '#fffbe6', border: '#e6c84a', text: '#a07c00' },
  confirmed: { bg: '#eaf4ea', border: '#6B7556', text: '#3a5230' },
  completed: { bg: '#e8f0fb', border: '#7a9fd4', text: '#2a4a80' },
  cancelled: { bg: '#fdf0f0', border: '#d4a0a0', text: '#8b3a3a' },
};

const NOTE_COLORS = ['#fffde7', '#fce4ec', '#e8f5e9', '#e3f2fd', '#f3e5f5', '#fff3e0'];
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
  const [form, setForm] = useState({ doctorName: '', appointmentDate: '', timeSlot: '', reason: '' });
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
          }
        : {
            doctorName: nameCheck.value,
            appointmentDate: form.appointmentDate,
            timeSlot: timeCheck.value,
            reason: reasonCheck.value,
          };

      await api.post('/appointments', payload);
      await fetchAppointments();
      setShowModal(false);
      setForm({ doctorName: '', appointmentDate: '', timeSlot: '', reason: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      const { data } = await api.patch(`/appointments/${id}/status`, { status });
      setAppointments(p => p.map(a => a._id === id ? { ...a, ...data.appointment, patientId: a.patientId } : a));
    } catch (err) { alert(err.response?.data?.message || 'Update failed'); }
  };

  const deleteAppointment = async (id) => {
    try {
      await api.delete(`/appointments/${id}`);
      setAppointments(p => p.filter(a => a._id !== id));
    } catch (err) { alert(err.response?.data?.message || 'Delete failed'); }
  };

  const inputStyle = { backgroundColor: '#fff', border: '1px solid #6B755555', color: '#3a3a2a', borderRadius: '6px', padding: '8px 12px', width: '100%', fontSize: '13px', outline: 'none', fontFamily: 'inherit' };

  return (
    <div className="min-h-screen pb-24 sm:pb-8" style={{ backgroundColor: '#FBEAD6' }}>
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold" style={{ color: '#6B7556', fontFamily: 'Georgia, serif' }}>Appointment Notepad</h1>
            <p className="text-xs sm:text-sm mt-1" style={{ color: '#6B7556aa' }}>
              {user?.role === 'patient' ? 'Your scheduled appointments' : 'Patient appointments to manage'}
            </p>
          </div>
          <button
            onClick={() => { setFormError(''); setError(''); setShowModal(true); }}
            className="w-full sm:w-auto px-5 py-2.5 sm:py-2 rounded-lg text-sm font-semibold transition-colors"
            style={{ backgroundColor: '#6B7556', color: '#FBEAD6', boxShadow: '0 2px 8px #6B755544' }}
          >
            + New Appointment
          </button>
        </div>

        {loading ? (
          <div className="text-center py-20" style={{ color: '#6B7556aa' }}>Loading...</div>
        ) : appointments.length === 0 ? (
          <div className="text-center py-16 sm:py-20">
            <div className="text-6xl mb-4">📝</div>
            <p style={{ color: '#6B7556aa' }}>No appointments yet. Your notepad is empty.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {appointments.map((a, i) => {
              const sc = STATUS_COLOR[a.status] || STATUS_COLOR.pending;
              const noteBg = NOTE_COLORS[i % NOTE_COLORS.length];
              return (
                <div
                  key={a._id}
                  className="rounded-xl p-4 sm:p-5 flex flex-col gap-3"
                  style={{ backgroundColor: noteBg, border: `1.5px solid ${sc.border}44`, boxShadow: '3px 4px 12px #6B755522', fontFamily: 'Georgia, serif', minHeight: '210px' }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-lg">📌</span>
                    <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ backgroundColor: sc.bg, color: sc.text, border: `1px solid ${sc.border}` }}>
                      {a.status}
                    </span>
                  </div>

                  <div className="break-words">
                    <p className="font-bold text-base" style={{ color: '#3a3a2a' }}>
                      {user?.role === 'doctor'
                        ? (a.patientName || a.patientId?.name || a.doctorName)
                        : (a.doctorName?.startsWith('Dr') ? a.doctorName : `Dr. ${a.doctorName}`)}
                    </p>
                  </div>

                  <div className="text-sm" style={{ color: '#5a5a3a' }}>
                    {new Date(a.appointmentDate).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })}
                    <br />
                    {a.timeSlot}
                  </div>

                  <div className="text-sm italic break-words" style={{ color: '#7a7a5a', borderTop: '1px dashed #6B755533', paddingTop: '8px' }}>
                    "{a.reason}"
                  </div>

                  <div className="flex gap-2 flex-wrap mt-auto pt-2" style={{ borderTop: '1px dashed #6B755533' }}>
                    <button
                      onClick={() => updateStatus(a._id, 'cancelled')}
                      disabled={a.status === 'cancelled' || a.status === 'completed'}
                      className="text-xs px-3 py-1.5 rounded-lg font-medium transition-opacity hover:opacity-80 disabled:opacity-40 disabled:cursor-not-allowed"
                      style={{ backgroundColor: '#fdf0f0', color: '#8b3a3a', border: '1px solid #d4a0a0' }}
                    >
                      Cancelled
                    </button>
                    <button
                      onClick={() => updateStatus(a._id, 'completed')}
                      disabled={a.status === 'cancelled' || a.status === 'completed'}
                      className="text-xs px-3 py-1.5 rounded-lg font-medium transition-opacity hover:opacity-80 disabled:opacity-40 disabled:cursor-not-allowed"
                      style={{ backgroundColor: '#e8f0fb', color: '#2a4a80', border: '1px solid #7a9fd4' }}
                    >
                      Completed
                    </button>
                    <button
                      onClick={() => deleteAppointment(a._id)}
                      className="text-xs px-3 py-1.5 rounded-lg font-medium transition-opacity hover:opacity-80 ml-auto"
                      style={{ backgroundColor: '#3a3a2a', color: '#fff', border: '1px solid #3a3a2a' }}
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
          className="fixed inset-0 flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto"
          style={{ backgroundColor: '#0005' }}
          onClick={e => { if (e.target === e.currentTarget) { setShowModal(false); setFormError(''); } }}
        >
          <div className="rounded-2xl p-5 sm:p-7 w-full max-w-md max-h-[90vh] overflow-y-auto my-auto" style={{ backgroundColor: '#fffde7', border: '2px solid #e6c84a', boxShadow: '0 8px 32px #0003', fontFamily: 'Georgia, serif' }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold" style={{ color: '#6B7556' }}>New Appointment</h2>
              <button onClick={() => { setShowModal(false); setFormError(''); }} style={{ color: '#6B7556aa', fontSize: '20px', lineHeight: 1 }}>×</button>
            </div>

            {(formError || error) && (
              <div className="text-sm p-3 rounded-lg mb-4" style={{ backgroundColor: '#fdf0f0', color: '#8b3a3a', border: '1px solid #d4a0a0' }}>{formError || error}</div>
            )}

            <form onSubmit={handleBook} className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1" style={{ color: '#6B7556' }}>{user?.role === 'doctor' ? 'Patient Name' : 'Doctor Name'}</label>
                <input type="text" required placeholder={user?.role === 'doctor' ? 'Enter patient name...' : 'e.g. Dr. Sarah Jenkins'} style={inputStyle} value={form.doctorName} onChange={set('doctorName')} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1" style={{ color: '#6B7556' }}>Date</label>
                  <input type="date" required min={getTodayDateString()} style={inputStyle} value={form.appointmentDate} onChange={set('appointmentDate')} />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1" style={{ color: '#6B7556' }}>Time Slot</label>
                  <div className="flex gap-1.5 items-center">
                    <input type="text" required placeholder="e.g. 10:30 AM" style={inputStyle} value={form.timeSlot} onChange={set('timeSlot')} />
                    <input
                      type="time"
                      aria-label="Pick appointment time"
                      title="Pick time"
                      className="shrink-0 rounded-md cursor-pointer"
                      style={{ backgroundColor: '#fff', border: '1px solid #6B755555', color: '#3a3a2a', padding: '7px 6px', fontSize: '12px', width: '38px' }}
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
                    className="text-xs px-2.5 py-1 rounded-full transition-colors"
                    style={{
                      backgroundColor: form.timeSlot === slot ? '#6B7556' : '#FBEAD6',
                      color: form.timeSlot === slot ? '#FBEAD6' : '#6B7556',
                      border: '1px solid #6B755555',
                    }}
                  >
                    {slot}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1" style={{ color: '#6B7556' }}>Reason</label>
                <textarea required rows={3} placeholder="Reason for visit..." style={{ ...inputStyle, resize: 'none' }} value={form.reason} onChange={set('reason')} />
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 mt-1">
                <button type="button" onClick={() => { setShowModal(false); setFormError(''); }} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B755555' }}>
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="flex-1 py-2 rounded-lg text-sm font-semibold disabled:opacity-50 transition-colors" style={{ backgroundColor: '#6B7556', color: '#FBEAD6' }}>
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
