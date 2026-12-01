import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import api from '../lib/api';
import BrandMark from '../components/BrandMark';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [resendStatus, setResendStatus] = useState('');
  const [resending, setResending] = useState(false);
  const [loading, setLoading] = useState(false);

  const [showForgot, setShowForgot] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStatus, setResetStatus] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetUrl, setResetUrl] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setUnverifiedEmail('');
    setResendStatus('');
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      const data = err.response?.data;
      setError(data?.message || 'Login failed');
      if (data?.code === 'EMAIL_NOT_VERIFIED') {
        setUnverifiedEmail(data.email || form.email);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!unverifiedEmail || resending) return;
    setResending(true);
    setResendStatus('');
    try {
      const { data } = await api.post('/auth/resend-verification', { email: unverifiedEmail });
      setResendStatus(data.message || 'Verification email sent! Please check your inbox.');
    } catch (err) {
      setResendStatus(err.response?.data?.message || 'Failed to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    setResetStatus('');
    try {
      const res = await api.post('/auth/forgot-password', { email: resetEmail });
      setResetStatus('success');
      if (res.data.resetUrl) setResetUrl(res.data.resetUrl);
    } catch (err) {
      setResetStatus(err.response?.data?.message || 'Something went wrong');
    } finally {
      setResetLoading(false);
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

        {!showForgot ? (
          <>
            <h2 className="font-display text-xl font-bold text-[#4a523b] mb-1">Welcome back</h2>
            <p className="text-sm text-[#6B7556]/85 mb-6">Sign in to access your reports and care tools.</p>

            {error && (
              <div className="text-sm p-3.5 rounded-xl mb-4 space-y-2 bg-[#FBEAD6] text-[#8b3a3a] border border-[#d4a0a0]">
                <p>{error}</p>
                {unverifiedEmail && (
                  <div>
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={resending}
                      className="text-xs font-semibold underline disabled:opacity-50 text-[#6B7556]"
                    >
                      {resending ? 'Sending verification email...' : 'Resend verification email'}
                    </button>
                    {resendStatus && <p className="text-xs mt-1 text-[#4a523b]">{resendStatus}</p>}
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  className="input-modern"
                  value={form.email}
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                />
              </div>
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wide text-[#4a523b]">
                    Password
                  </label>
                  <button
                    type="button"
                    className="text-xs font-medium text-[#4a523b] hover:underline"
                    onClick={() => setShowForgot(true)}
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  className="input-modern"
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] disabled:opacity-50 transition-colors shadow-sm"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <p className="text-center text-sm mt-6 text-[#4a523b]">
              Don't have an account?{' '}
              <Link to="/register" className="font-semibold text-[#3b422e] underline-offset-2 hover:underline">
                Create one
              </Link>
            </p>
          </>
        ) : (
          <>
            <h2 className="font-display text-xl font-bold text-[#4a523b] mb-1">Reset Password</h2>
            <p className="text-sm text-[#6B7556]/85 mb-6">Enter your email and we'll send a reset link.</p>
            {resetStatus === 'success' ? (
              <div className="text-sm p-3.5 rounded-xl mb-4 bg-[#FBEAD6] text-[#3a5230] border border-[#6B7556]">
                Check your email for the reset link.
                {resetUrl && (
                  <div className="mt-2 break-all text-xs">
                    <span className="font-semibold">Dev link: </span>
                    <a href={resetUrl} className="underline">{resetUrl}</a>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                {resetStatus && (
                  <div className="text-sm p-3.5 rounded-xl bg-[#FBEAD6] text-[#8b3a3a] border border-[#d4a0a0]">
                    {resetStatus}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    className="input-modern"
                    value={resetEmail}
                    onChange={e => { setResetEmail(e.target.value); setResetStatus(''); }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] disabled:opacity-50 transition-colors shadow-sm"
                >
                  {resetLoading ? 'Sending...' : 'Send Reset Link'}
                </button>
              </form>
            )}
            <button
              className="text-sm mt-5 font-medium text-[#4a523b] hover:underline"
              onClick={() => { setShowForgot(false); setResetStatus(''); setResetEmail(''); setResetUrl(''); }}
            >
              ← Back to Sign In
            </button>
          </>
        )}
      </div>
    </div>
  );
}
