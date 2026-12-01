import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../lib/api';
import BrandMark from '../components/BrandMark';

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) return setStatus('Passwords do not match');
    if (password.length < 6) return setStatus('Password must be at least 6 characters');
    setLoading(true);
    setStatus('');
    try {
      await api.post(`/auth/reset-password/${token}`, { password });
      setStatus('success');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setStatus(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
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

        {status === 'success' ? (
          <div className="text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center text-3xl bg-[#eaf4ea] border border-[#6B7556]">
              ✅
            </div>
            <h2 className="font-display text-xl font-bold text-[#4a523b]">Password Updated</h2>
            <p className="text-sm text-[#6B7556]/85">Redirecting you to sign in...</p>
          </div>
        ) : (
          <>
            <h2 className="font-display text-xl font-bold text-[#4a523b] mb-1">Set New Password</h2>
            <p className="text-sm text-[#6B7556]/85 mb-6">Enter your new password below.</p>
            {status && (
              <div className="text-sm p-3.5 rounded-xl mb-4 bg-[#FBEAD6] text-[#8b3a3a] border border-[#d4a0a0]">
                {status}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="At least 6 characters"
                  className="input-modern"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="Re-enter password"
                  className="input-modern"
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] disabled:opacity-50 transition-colors shadow-sm"
              >
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
