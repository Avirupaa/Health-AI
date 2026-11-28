import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{backgroundColor: '#FBEAD6'}}>
      <div className="rounded-2xl shadow-lg p-8 w-full max-w-md" style={{backgroundColor: '#E5BCA9', border: '1px solid #6B755633'}}>
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold" style={{color: '#6B7556'}}>Health AI</h1>
          <p className="mt-1 text-sm" style={{color: '#6B7556cc'}}>Medical Report Intelligence</p>
        </div>
        <h2 className="text-xl font-semibold mb-6" style={{color: '#6B7556'}}>Sign In</h2>
        {error && <div className="text-sm p-3 rounded-lg mb-4" style={{backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B7556'}}>{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Email</label>
            <input type="email" required className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={{backgroundColor: '#FBEAD6', border: '1px solid #6B755655', color: '#6B7556'}} value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Password</label>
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
      </div>
    </div>
  );
}
