import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';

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
    <div className="min-h-screen flex items-center justify-center p-4" style={{backgroundColor: '#FBEAD6'}}>
      <div className="rounded-2xl shadow-lg p-5 sm:p-8 w-full max-w-md" style={{backgroundColor: '#E5BCA9', border: '1px solid #6B755633'}}>
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold" style={{color: '#6B7556'}}>Health AI</h1>
          <p className="mt-1 text-sm" style={{color: '#6B7556cc'}}>Medical Report Intelligence</p>
        </div>

        {!showForgot ? (
          <>
            <h2 className="text-xl font-semibold mb-6" style={{color: '#6B7556'}}>Sign In</h2>
            {error && (
              <div className="text-sm p-3 rounded-lg mb-4 space-y-2" style={{backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B7556'}}>
                <p>{error}</p>
                {unverifiedEmail && (
                  <div>
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={resending}
                      className="text-xs font-semibold underline disabled:opacity-50"
                      style={{color: '#6B7556'}}
                    >
                      {resending ? 'Sending verification email...' : 'Resend verification email'}
                    </button>
                    {resendStatus && <p className="text-xs mt-1">{resendStatus}</p>}
                  </div>
                )}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Email</label>
                <input type="email" required className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={{backgroundColor: '#FBEAD6', border: '1px solid #6B755655', color: '#6B7556'}} value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
              </div>
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm font-medium" style={{color: '#6B7556'}}>Password</label>
                  <button type="button" className="text-xs hover:underline" style={{color: '#6B7556'}} onClick={() => setShowForgot(true)}>Forgot password?</button>
                </div>
                <input type="password" required className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={{backgroundColor: '#FBEAD6', border: '1px solid #6B755655', color: '#6B7556'}} value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} />
              </div>
              <button type="submit" disabled={loading} className="w-full py-2 rounded-lg font-medium disabled:opacity-50 transition-colors" style={{backgroundColor: '#6B7556', color: '#FBEAD6'}}>
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
            <p className="text-center text-sm mt-6" style={{color: '#6B7556'}}>
              Don't have an account?{' '}
              <Link to="/register" className="font-semibold hover:underline" style={{color: '#6B7556'}}>Register</Link>
            </p>
          </>
        ) : (
          <>
            <h2 className="text-xl font-semibold mb-2" style={{color: '#6B7556'}}>Reset Password</h2>
            <p className="text-sm mb-6" style={{color: '#6B7556cc'}}>Enter your email and we'll send a reset link.</p>
            {resetStatus === 'success' ? (
              <div className="text-sm p-3 rounded-lg mb-4" style={{backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B7556'}}>
                Check your email for the reset link.
                {resetUrl && <div className="mt-2 break-all"><span className="font-medium">Dev link: </span><a href={resetUrl} className="underline">{resetUrl}</a></div>}
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                {resetStatus && <div className="text-sm p-3 rounded-lg" style={{backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B7556'}}>{resetStatus}</div>}
                <div>
                  <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Email</label>
                  <input type="email" required className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={{backgroundColor: '#FBEAD6', border: '1px solid #6B755655', color: '#6B7556'}} value={resetEmail} onChange={e => { setResetEmail(e.target.value); setResetStatus(''); }} />
                </div>
                <button type="submit" disabled={resetLoading} className="w-full py-2 rounded-lg font-medium disabled:opacity-50" style={{backgroundColor: '#6B7556', color: '#FBEAD6'}}>
                  {resetLoading ? 'Sending...' : 'Send Reset Link'}
                </button>
              </form>
            )}
            <button className="text-sm mt-4 hover:underline" style={{color: '#6B7556'}} onClick={() => { setShowForgot(false); setResetStatus(''); setResetEmail(''); setResetUrl(''); }}>
              ← Back to Sign In
            </button>
          </>
        )}
      </div>
    </div>
  );
}
