import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

// Deduplicate token verification calls across React StrictMode double mounts
const verificationRequests = new Map();

function verifyEmailOnce(token) {
  if (!verificationRequests.has(token)) {
    const req = api.get(`/auth/verify-email/${token}`).then(r => r.data);
    verificationRequests.set(token, req);
  }
  return verificationRequests.get(token);
}

export default function VerifyEmail() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { completeAuth } = useAuth();

  const [status, setStatus] = useState('verifying'); // verifying | success | error
  const [message, setMessage] = useState('');

  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState('');

  useEffect(() => {
    let active = true;
    verifyEmailOnce(token)
      .then((data) => {
        if (!active) return;
        if (data.token && data.user) {
          completeAuth(data.token, data.user);
        }
        setMessage(data.message || 'Your email has been verified!');
        setStatus('success');
      })
      .catch((err) => {
        if (!active) return;
        setMessage(err.response?.data?.message || 'Invalid or expired verification link.');
        setStatus('error');
      });
    return () => { active = false; };
  }, [token, completeAuth]);

  const handleResend = async (e) => {
    e.preventDefault();
    if (!resendEmail.trim() || resending) return;
    setResending(true);
    setResendFeedback('');
    try {
      const { data } = await api.post('/auth/resend-verification', { email: resendEmail.trim() });
      setResendFeedback(data.message || 'Verification email sent! Please check your inbox.');
    } catch (err) {
      setResendFeedback(err.response?.data?.message || 'Failed to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  const inputStyle = { backgroundColor: '#FBEAD6', border: '1px solid #6B755655', color: '#6B7556' };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: '#FBEAD6' }}>
      <div className="rounded-2xl shadow-lg p-5 sm:p-8 w-full max-w-md text-center" style={{ backgroundColor: '#E5BCA9', border: '1px solid #6B755633' }}>
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: '#6B7556' }}>Health AI</h1>
          <p className="mt-1 text-sm" style={{ color: '#6B7556cc' }}>Medical Report Intelligence</p>
        </div>

        {status === 'verifying' && (
          <div className="py-6 space-y-3">
            <div className="text-5xl">⏳</div>
            <h2 className="text-xl font-semibold" style={{ color: '#6B7556' }}>Verifying Email...</h2>
            <p className="text-sm" style={{ color: '#6B7556aa' }}>Please wait while we confirm your email address.</p>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-4">
            <div className="text-5xl">✅</div>
            <h2 className="text-xl font-semibold" style={{ color: '#6B7556' }}>Email Verified</h2>
            <p className="text-sm" style={{ color: '#6B7556' }}>{message}</p>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="w-full py-2.5 rounded-lg font-medium transition-colors"
              style={{ backgroundColor: '#6B7556', color: '#FBEAD6' }}
            >
              Continue to Dashboard
            </button>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4">
            <div className="text-5xl">⚠️</div>
            <h2 className="text-xl font-semibold" style={{ color: '#8b3a3a' }}>Verification Failed</h2>
            <p className="text-sm" style={{ color: '#6B7556' }}>{message}</p>

            <form onSubmit={handleResend} className="space-y-3 pt-2 text-left">
              <label className="block text-xs font-medium" style={{ color: '#6B7556' }}>
                Need a new verification link?
              </label>
              <input
                type="email"
                required
                placeholder="Enter your registered email"
                className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none"
                style={inputStyle}
                value={resendEmail}
                onChange={e => setResendEmail(e.target.value)}
              />
              <button
                type="submit"
                disabled={resending}
                className="w-full py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                style={{ backgroundColor: '#6B7556', color: '#FBEAD6' }}
              >
                {resending ? 'Sending...' : 'Resend Verification Email'}
              </button>
              {resendFeedback && (
                <div className="text-xs p-2.5 rounded-lg" style={{ backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B7556' }}>
                  {resendFeedback}
                </div>
              )}
            </form>

            <p className="text-sm pt-2">
              <Link to="/login" className="font-semibold hover:underline" style={{ color: '#6B7556' }}>
                ← Back to Sign In
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
