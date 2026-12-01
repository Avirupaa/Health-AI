import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import api from '../lib/api';
import { validatePersonName } from '../utils/validation';
import BrandMark from '../components/BrandMark';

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
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'patient', dob: '', gender: 'female', specialization: '' });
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

  return (
    <div className="app-canvas flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="card-surface rounded-3xl p-5 sm:p-9 w-full max-w-md my-auto">
        <div className="flex flex-col items-center text-center mb-7">
          <BrandMark size={46} />
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#6B7556] mt-3">
            Health AI
          </h1>
          <p className="mt-1 text-sm text-[#6B7556]/80">Medical Report Intelligence</p>
        </div>

        {verificationInfo ? (
          <div className="text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center text-3xl bg-[#FBEAD6] border border-[#6B7556]/25">
              📧
            </div>
            <h2 className="font-display text-xl font-bold text-[#4a523b]">Verify Your Email</h2>
            <p className="text-sm leading-relaxed text-[#4a523b]">
              {verificationInfo.message}
            </p>
            <div className="text-xs px-3.5 py-2.5 rounded-xl break-all font-medium bg-[#FBEAD6] text-[#4a523b] border border-[#6B7556]/30">
              Sent to: <span className="font-semibold">{verificationInfo.email}</span>
            </div>
            {resendMessage && (
              <div className="text-xs p-3 rounded-xl bg-[#FBEAD6] text-[#3a5230] border border-[#6B7556]">
                {resendMessage}
              </div>
            )}
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="w-full py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] disabled:opacity-50 transition-colors shadow-sm"
            >
              {resending ? 'Sending...' : 'Resend Verification Email'}
            </button>
            <p className="text-sm pt-2 text-[#4a523b]">
              Already verified?{' '}
              <Link to="/login" className="font-semibold text-[#3b422e] hover:underline">Sign In</Link>
            </p>
          </div>
        ) : (
          <>
            <h2 className="font-display text-xl font-bold text-[#4a523b] mb-1">Create Account</h2>
            <p className="text-sm text-[#6B7556]/85 mb-5">Get started with personalized health insights.</p>

            {error && (
              <div className="text-sm p-3.5 rounded-xl mb-4 bg-[#FBEAD6] text-[#8b3a3a] border border-[#d4a0a0]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                  I am a
                </label>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#FBEAD6]/75 border border-[#6B7556]/25">
                  {['patient', 'doctor'].map(roleOption => (
                    <button
                      key={roleOption}
                      type="button"
                      onClick={() => setForm(p => ({ ...p, role: roleOption }))}
                      className={`py-2 rounded-lg text-sm font-semibold capitalize transition-all ${
                        form.role === roleOption
                          ? 'bg-[#6B7556] text-[#FBEAD6] shadow-sm'
                          : 'text-[#4a523b] hover:bg-[#FBEAD6]'
                      }`}
                    >
                      {roleOption}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={form.role === 'doctor' ? 'e.g. Dr. Sarah Jenkins' : 'e.g. Alex Morgan'}
                    className="input-modern"
                    value={form.name}
                    onChange={set('name')}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    className="input-modern"
                    value={form.email}
                    onChange={set('email')}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="At least 6 characters"
                    className="input-modern"
                    value={form.password}
                    onChange={set('password')}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                    Gender
                  </label>
                  <select className="input-modern" value={form.gender} onChange={set('gender')}>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    required={form.role === 'patient'}
                    max={getTodayDateString()}
                    className="input-modern"
                    value={form.dob}
                    onChange={set('dob')}
                  />
                </div>
                {form.role === 'doctor' && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                      Specialization
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Cardiology"
                      className="input-modern"
                      value={form.specialization}
                      onChange={set('specialization')}
                    />
                  </div>
                )}
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] disabled:opacity-50 transition-colors shadow-sm"
              >
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>
            <p className="text-center text-sm mt-6 text-[#4a523b]">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[#3b422e] hover:underline">Sign In</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
