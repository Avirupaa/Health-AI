import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../lib/api';
import { useAuth } from '../context/useAuth';
import BrandMark from '../components/BrandMark';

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

  const [status, setStatus] = useState('verifying');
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

  return (
    <div className="app-canvas flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="card-surface rounded-3xl p-5 sm:p-9 w-full max-w-md text-center my-auto">
        <div className="flex flex-col items-center mb-6">
          <BrandMark size={46} />
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#6B7556] mt-3">
            Health AI
          </h1>
          <p className="mt-1 text-sm text-[#6B7556]/80">Medical Report Intelligence</p>
        </div>

        {status === 'verifying' && (
          <div className="py-6 space-y-3">
            <div className="w-10 h-10 rounded-full border-2 border-[#6B7556]/25 border-t-[#6B7556] animate-spin mx-auto" />
            <h2 className="font-display text-xl font-bold text-[#4a523b]">Verifying Email...</h2>
            <p className="text-sm text-[#6B7556]/85">Please wait while we confirm your email address.</p>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-4">
            <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center text-3xl bg-[#eaf4ea] border border-[#6B7556]">
              ✅
            </div>
            <h2 className="font-display text-xl font-bold text-[#4a523b]">Email Verified</h2>
            <p className="text-sm text-[#4a523b]">{message}</p>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="w-full py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] transition-colors shadow-sm"
            >
              Continue to Dashboard
            </button>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4">
            <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center text-3xl bg-[#fdf0f0] border border-[#d4a0a0]">
              ⚠️
            </div>
            <h2 className="font-display text-xl font-bold text-[#8b3a3a]">Verification Failed</h2>
            <p className="text-sm text-[#4a523b]">{message}</p>

            <form onSubmit={handleResend} className="space-y-3 pt-2 text-left">
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b]">
                Need a new verification link?
              </label>
              <input
                type="email"
                required
                placeholder="Enter your registered email"
                className="input-modern"
                value={resendEmail}
                onChange={e => setResendEmail(e.target.value)}
              />
              <button
                type="submit"
                disabled={resending}
                className="w-full py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] disabled:opacity-50 transition-colors shadow-sm"
              >
                {resending ? 'Sending...' : 'Resend Verification Email'}
              </button>
              {resendFeedback && (
                <div className="text-xs p-3 rounded-xl bg-[#FBEAD6] text-[#4a523b] border border-[#6B7556]">
                  {resendFeedback}
                </div>
              )}
            </form>

            <p className="text-sm pt-2">
              <Link to="/login" className="font-semibold text-[#3b422e] hover:underline">
                ← Back to Sign In
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
