import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { validatePersonName } from '../utils/validation';

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'patient', dob: '', gender: 'male', specialization: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [verificationInfo, setVerificationInfo] = useState(null);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const nameLabel = form.role === 'doctor' ? 'Doctor name' : 'Patient name';
    const nameCheck = validatePersonName(form.name, nameLabel);
    if (!nameCheck.valid) {
      setError(nameCheck.message);
      return;
    }

    if (form.dob) {
      const picked = new Date(form.dob);
      if (isNaN(picked.getTime()) || picked > new Date()) {
        setError('Date of birth must be a valid past date.');
        return;
      }
    }

    setLoading(true);
    try {
      const data = await register({
        ...form,
        name: nameCheck.value,
        dob: form.dob || undefined,
      });
      if (data?.requiresVerification) {
        setVerificationInfo({
          email: data.email || form.email,
          emailSent: data.emailSent,
          message: data.message,
        });
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!verificationInfo?.email || resending) return;
    setResending(true);
    setResendMessage('');
    try {
      const { data } = await api.post('/auth/resend-verification', { email: verificationInfo.email });
      setResendMessage(data.message || 'Verification email sent! Please check your inbox.');
    } catch (err) {
      setResendMessage(err.response?.data?.message || 'Could not send verification email.');
    } finally {
      setResending(false);
    }
  };

  const inputStyle = { backgroundColor: '#FBEAD6', border: '1px solid #6B755655', color: '#6B7556' };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{backgroundColor: '#FBEAD6'}}>
      <div className="rounded-2xl shadow-lg p-5 sm:p-8 w-full max-w-md" style={{backgroundColor: '#E5BCA9', border: '1px solid #6B755633'}}>
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold" style={{color: '#6B7556'}}>Health AI</h1>
          <p className="mt-1 text-sm" style={{color: '#6B7556cc'}}>Medical Report Intelligence</p>
        </div>

        {verificationInfo ? (
          <div className="text-center space-y-4">
            <div className="text-5xl">📧</div>
            <h2 className="text-xl font-semibold" style={{color: '#6B7556'}}>Verify Your Email</h2>
            <p className="text-sm leading-relaxed" style={{color: '#6B7556'}}>
              {verificationInfo.message}
            </p>
            <div className="text-xs px-3 py-2 rounded-lg break-all font-medium" style={{backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B755644'}}>
              Sent to: {verificationInfo.email}
            </div>
            {resendMessage && (
              <div className="text-xs p-3 rounded-lg" style={{backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B7556'}}>
                {resendMessage}
              </div>
            )}
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="w-full py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors"
              style={{backgroundColor: '#6B7556', color: '#FBEAD6'}}
            >
              {resending ? 'Sending...' : 'Resend Verification Email'}
            </button>
            <p className="text-sm pt-2" style={{color: '#6B7556'}}>
              Already verified?{' '}
              <Link to="/login" className="font-semibold hover:underline" style={{color: '#6B7556'}}>Sign In</Link>
            </p>
          </div>
        ) : (
          <>
            <h2 className="text-xl font-semibold mb-5 sm:mb-6" style={{color: '#6B7556'}}>Create Account</h2>
            {error && <div className="text-sm p-3 rounded-lg mb-4" style={{backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B7556'}}>{error}</div>}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Full Name</label>
                  <input type="text" required placeholder={form.role === 'doctor' ? 'e.g. Dr. Sarah Jenkins' : 'e.g. Alex Morgan'} className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={inputStyle} value={form.name} onChange={set('name')} />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Email</label>
                  <input type="email" required className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={inputStyle} value={form.email} onChange={set('email')} />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Password</label>
                  <input type="password" required minLength={6} className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={inputStyle} value={form.password} onChange={set('password')} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Role</label>
                  <select className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={inputStyle} value={form.role} onChange={set('role')}>
                    <option value="patient">Patient</option>
                    <option value="doctor">Doctor</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Gender</label>
                  <select className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={inputStyle} value={form.gender} onChange={set('gender')}>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className={form.role === 'doctor' ? '' : 'sm:col-span-2'}>
                  <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Date of Birth</label>
                  <input type="date" required={form.role === 'patient'} max={getTodayDateString()} className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={inputStyle} value={form.dob} onChange={set('dob')} />
                </div>
                {form.role === 'doctor' && (
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Specialization</label>
                    <input type="text" placeholder="e.g. Cardiology" className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={inputStyle} value={form.specialization} onChange={set('specialization')} />
                  </div>
                )}
              </div>
              <button type="submit" disabled={loading} className="w-full py-2.5 rounded-lg font-medium disabled:opacity-50 transition-colors" style={{backgroundColor: '#6B7556', color: '#FBEAD6'}}>
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>
            <p className="text-center text-sm mt-6" style={{color: '#6B7556'}}>
              Already have an account?{' '}
              <Link to="/login" className="font-semibold hover:underline" style={{color: '#6B7556'}}>Sign In</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
