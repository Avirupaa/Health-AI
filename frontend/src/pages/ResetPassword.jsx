import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../lib/api';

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

  const inputStyle = { backgroundColor: '#FBEAD6', border: '1px solid #6B755655', color: '#6B7556' };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: '#FBEAD6' }}>
      <div className="rounded-2xl shadow-lg p-5 sm:p-8 w-full max-w-md" style={{ backgroundColor: '#E5BCA9', border: '1px solid #6B755633' }}>
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: '#6B7556' }}>Health AI</h1>
          <p className="mt-1 text-sm" style={{ color: '#6B7556cc' }}>Medical Report Intelligence</p>
        </div>
        {status === 'success' ? (
          <div className="text-center">
            <div className="text-5xl mb-4">✅</div>
            <h2 className="text-xl font-semibold mb-2" style={{ color: '#6B7556' }}>Password Updated</h2>
            <p className="text-sm" style={{ color: '#6B7556aa' }}>Redirecting you to sign in...</p>
          </div>
        ) : (
          <>
            <h2 className="text-xl font-semibold mb-2" style={{ color: '#6B7556' }}>Set New Password</h2>
            <p className="text-sm mb-6" style={{ color: '#6B7556cc' }}>Enter your new password below.</p>
            {status && <div className="text-sm p-3 rounded-lg mb-4" style={{ backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B7556' }}>{status}</div>}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#6B7556' }}>New Password</label>
                <input type="password" required className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={inputStyle} value={password} onChange={e => setPassword(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#6B7556' }}>Confirm Password</label>
                <input type="password" required className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={inputStyle} value={confirm} onChange={e => setConfirm(e.target.value)} />
              </div>
              <button type="submit" disabled={loading} className="w-full py-2 rounded-lg font-medium disabled:opacity-50 transition-colors" style={{ backgroundColor: '#6B7556', color: '#FBEAD6' }}>
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
