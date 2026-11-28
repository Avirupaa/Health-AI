import { useEffect, useState } from 'react';
import api from '../lib/api';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

const STATUS_STYLES = {
  pending:   { backgroundColor: '#E5BCA966', color: '#6B7556', border: '1px solid #6B755555' },
  confirmed: { backgroundColor: '#6B755522', color: '#6B7556', border: '1px solid #6B755555' },
  completed: { backgroundColor: '#6B755544', color: '#6B7556', border: '1px solid #6B755577' },
  cancelled: { backgroundColor: '#FBEAD6',   color: '#6B7556aa', border: '1px solid #6B755533' },
};

export default function Appointments() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ doctorId: '', appointmentDate: '', timeSlot: '', reason: '' });
  const [doctorSearch, setDoctorSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchAppointments = () => api.get('/appointments').then(r => setAppointments(r.data.appointments));

  useEffect(() => {
    Promise.all([
      fetchAppointments(),
      user?.role === 'patient' ? api.get('/auth/doctors').then(r => setDoctors(r.data.doctors)) : Promise.resolve(),
    ]).finally(() => setLoading(false));
  }, [user]);

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleBook = async (e) => {
    e.preventDefault();
    if (!form.doctorId) { setError('Please select a doctor from the suggestions list'); return; }
    setSubmitting(true);
    setError('');
    try {
      await api.post('/appointments', form);
      await fetchAppointments();
      setShowForm(false);
      setForm({ doctorId: '', appointmentDate: '', timeSlot: '', reason: '' });
      setDoctorSearch('');
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      const { data } = await api.patch(`/appointments/${id}/status`, { status });
      setAppointments(p => p.map(a => a._id === id ? data.appointment : a));
    } catch (err) {
      alert(err.response?.data?.message || 'Update failed');
    }
  };

  const inputStyle = { backgroundColor: '#FBEAD6', border: '1px solid #6B755555', color: '#6B7556' };

  return (
    <div className="min-h-screen" style={{backgroundColor: '#FBEAD6'}}>
      <Navbar />
      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold" style={{color: '#6B7556'}}>Appointments</h1>
          {user?.role === 'patient' && (
            <button onClick={() => setShowForm(p => !p)} className="px-4 py-2 rounded-lg text-sm font-medium transition-colors" style={{backgroundColor: '#6B7556', color: '#FBEAD6'}}>
              {showForm ? 'Cancel' : '+ Book Appointment'}
            </button>
          )}
        </div>

        {showForm && (
          <div className="rounded-2xl p-6 mb-6" style={{backgroundColor: '#E5BCA9', border: '1px solid #6B755533'}}>
            <h2 className="font-semibold mb-4" style={{color: '#6B7556'}}>Book New Appointment</h2>
            {error && <div className="text-sm p-3 rounded-lg mb-4" style={{backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B7556'}}>{error}</div>}
            <form onSubmit={handleBook} className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Doctor</label>
                <input
                  type="text"
                  required
                  placeholder="Search by name or specialization..."
                  className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none"
                  style={{...inputStyle, border: form.doctorId ? '1px solid #6B7556' : '1px solid #6B755555'}}
                  value={doctorSearch}
                  onChange={e => { setDoctorSearch(e.target.value); setForm(p => ({ ...p, doctorId: '' })); }}
                />
                {form.doctorId && (
                  <p className="text-xs mt-1" style={{color: '#6B7556'}}>✓ Doctor selected</p>
                )}
                {doctorSearch.length > 0 && !form.doctorId && (
                  <div className="rounded-lg mt-1 overflow-hidden" style={{border: '1px solid #6B755533', backgroundColor: '#FBEAD6'}}>
                    {doctors.filter(d =>
                      d.name.toLowerCase().includes(doctorSearch.toLowerCase()) ||
                      (d.specialization || '').toLowerCase().includes(doctorSearch.toLowerCase())
                    ).length === 0 ? (
                      <div className="px-3 py-2 text-sm" style={{color: '#6B7556aa'}}>No doctors found</div>
                    ) : (
                      doctors.filter(d =>
                        d.name.toLowerCase().includes(doctorSearch.toLowerCase()) ||
                        (d.specialization || '').toLowerCase().includes(doctorSearch.toLowerCase())
                      ).map(d => (
                        <button
                          key={d._id}
                          type="button"
                          className="w-full text-left px-3 py-2 text-sm hover:opacity-80 transition-colors"
                          style={{color: '#6B7556', borderBottom: '1px solid #6B755522'}}
                          onClick={() => { setForm(p => ({ ...p, doctorId: d._id })); setDoctorSearch(`Dr. ${d.name}${d.specialization ? ` — ${d.specialization}` : ''}`); }}
                        >
                          Dr. {d.name}{d.specialization ? ` — ${d.specialization}` : ''}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Date</label>
                <input type="date" required className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={inputStyle} value={form.appointmentDate} onChange={set('appointmentDate')} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Time Slot</label>
                <input type="text" required placeholder="e.g. 10:30 AM" className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={inputStyle} value={form.timeSlot} onChange={set('timeSlot')} />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Reason</label>
                <textarea required rows={2} className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none resize-none" style={inputStyle} value={form.reason} onChange={set('reason')} />
              </div>
              <div className="col-span-2">
                <button type="submit" disabled={submitting} className="px-6 py-2 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors" style={{backgroundColor: '#6B7556', color: '#FBEAD6'}}>
                  {submitting ? 'Booking...' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          </div>
        )}

        {loading ? (
          <div className="text-center py-20" style={{color: '#6B7556aa'}}>Loading...</div>
        ) : appointments.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">📅</div>
            <p style={{color: '#6B7556aa'}}>No appointments yet</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {appointments.map(a => (
              <div key={a._id} className="rounded-xl p-5" style={{backgroundColor: '#E5BCA9', border: '1px solid #6B755533'}}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="font-semibold" style={{color: '#6B7556'}}>
                        {user?.role === 'doctor' ? a.patientId?.name : `Dr. ${a.doctorId?.name}`}
                      </h3>
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={STATUS_STYLES[a.status]}>{a.status}</span>
                    </div>
                    {user?.role === 'patient' && a.doctorId?.specialization && (
                      <p className="text-sm" style={{color: '#6B7556aa'}}>{a.doctorId.specialization}</p>
                    )}
                    <p className="text-sm mt-1" style={{color: '#6B7556aa'}}>
                      {new Date(a.appointmentDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} at {a.timeSlot}
                    </p>
                    <p className="text-sm mt-1" style={{color: '#6B7556aa'}}>Reason: {a.reason}</p>
                  </div>
                  {user?.role === 'doctor' && a.status !== 'completed' && a.status !== 'cancelled' && (
                    <div className="flex gap-2">
                      {a.status === 'pending' && (
                        <button onClick={() => updateStatus(a._id, 'confirmed')} className="text-xs px-3 py-1.5 rounded-lg transition-colors" style={{backgroundColor: '#6B7556', color: '#FBEAD6'}}>Confirm</button>
                      )}
                      {a.status === 'confirmed' && (
                        <button onClick={() => updateStatus(a._id, 'completed')} className="text-xs px-3 py-1.5 rounded-lg transition-colors" style={{backgroundColor: '#6B755588', color: '#FBEAD6'}}>Complete</button>
                      )}
                      <button onClick={() => updateStatus(a._id, 'cancelled')} className="text-xs px-3 py-1.5 rounded-lg transition-colors" style={{backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B755555'}}>Cancel</button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
