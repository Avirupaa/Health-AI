import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'patient', age: '', gender: 'male', specialization: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register({ ...form, age: form.age ? Number(form.age) : undefined });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = { backgroundColor: '#FBEAD6', border: '1px solid #6B755655', color: '#6B7556' };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{backgroundColor: '#FBEAD6'}}>
      <div className="rounded-2xl shadow-lg p-8 w-full max-w-md" style={{backgroundColor: '#E5BCA9', border: '1px solid #6B755633'}}>
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold" style={{color: '#6B7556'}}>Health AI</h1>
          <p className="mt-1 text-sm" style={{color: '#6B7556cc'}}>Medical Report Intelligence</p>
        </div>
        <h2 className="text-xl font-semibold mb-6" style={{color: '#6B7556'}}>Create Account</h2>
        {error && <div className="text-sm p-3 rounded-lg mb-4" style={{backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B7556'}}>{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Full Name</label>
              <input type="text" required className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={inputStyle} value={form.name} onChange={set('name')} />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Email</label>
              <input type="email" required className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={inputStyle} value={form.email} onChange={set('email')} />
            </div>
            <div className="col-span-2">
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
            <div>
              <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Age</label>
              <input type="number" min={1} className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={inputStyle} value={form.age} onChange={set('age')} />
            </div>
            {form.role === 'doctor' && (
              <div>
                <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Specialization</label>
                <input type="text" className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none" style={inputStyle} value={form.specialization} onChange={set('specialization')} />
              </div>
            )}
          </div>
          <button type="submit" disabled={loading} className="w-full py-2 rounded-lg font-medium disabled:opacity-50 transition-colors" style={{backgroundColor: '#6B7556', color: '#FBEAD6'}}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
        <p className="text-center text-sm mt-6" style={{color: '#6B7556'}}>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold hover:underline" style={{color: '#6B7556'}}>Sign In</Link>
        </p>
      </div>
    </div>
  );
}
