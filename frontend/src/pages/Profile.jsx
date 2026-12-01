import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/useAuth';
import { validatePersonName } from '../utils/validation';

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toDateInputValue(dob) {
  if (!dob) return '';
  const parsed = new Date(dob);
  if (isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
}

function formatDobDisplay(dob) {
  if (!dob) return 'Not set';
  const parsed = new Date(dob);
  if (isNaN(parsed.getTime())) return 'Not set';
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export default function Profile() {
  const { user, updateProfile, deleteAccount, logout } = useAuth();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || '',
    dob: toDateInputValue(user?.dob),
    gender: user?.gender || 'male',
    specialization: user?.specialization || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isPatient = user?.role === 'patient';

  const startEditing = () => {
    setForm({
      name: user?.name || '',
      dob: toDateInputValue(user?.dob),
      gender: user?.gender || 'male',
      specialization: user?.specialization || '',
    });
    setError('');
    setSuccess('');
    setEditing(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const nameLabel = isPatient ? 'Patient name' : 'Doctor name';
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

    setSaving(true);
    try {
      await updateProfile({
        name: nameCheck.value,
        dob: form.dob || null,
        gender: form.gender,
        specialization: user?.role === 'doctor' ? form.specialization : undefined,
      });
      setEditing(false);
      setSuccess('Profile updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleDeleteAccount = async () => {
    setError('');
    setDeleting(true);
    try {
      await deleteAccount();
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete account');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const initials = (user?.name || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('');

  const inputStyle = { backgroundColor: '#FBEAD6', border: '1px solid #6B755655', color: '#6B7556' };

  return (
    <div className="min-h-screen pb-24 sm:pb-8" style={{ backgroundColor: '#FBEAD6' }}>
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="rounded-2xl shadow-md p-5 sm:p-8" style={{ backgroundColor: '#E5BCA9', border: '1px solid #6B755633' }}>
          {/* Top header with visible Name & Role */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6" style={{ borderBottom: '1px solid #6B755633' }}>
            <div className="flex items-center gap-4 min-w-0">
              <div
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center text-lg sm:text-xl font-bold shrink-0"
                style={{ backgroundColor: '#6B7556', color: '#FBEAD6' }}
              >
                {initials}
              </div>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold break-words" style={{ color: '#6B7556' }}>
                  {user?.name}
                </h1>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span
                    className="inline-block text-xs font-semibold px-3 py-0.5 rounded-full"
                    style={{ backgroundColor: '#6B7556', color: '#FBEAD6' }}
                  >
                    {isPatient ? 'Patient' : 'Doctor'}
                  </span>
                  {user?.role === 'doctor' && user?.specialization && (
                    <span className="text-xs font-medium" style={{ color: '#6B7556cc' }}>
                      • {user.specialization}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 sm:shrink-0">
              {!editing && (
                <button
                  onClick={startEditing}
                  className="px-4 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-90"
                  style={{ backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B755655' }}
                >
                  Edit Profile
                </button>
              )}
              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90"
                style={{ backgroundColor: '#8b3a3a', color: '#FBEAD6' }}
              >
                Logout
              </button>
            </div>
          </div>

          {success && (
            <div className="mt-4 text-sm p-3 rounded-lg" style={{ backgroundColor: '#eaf4ea', color: '#3a5230', border: '1px solid #6B7556' }}>
              {success}
            </div>
          )}
          {error && (
            <div className="mt-4 text-sm p-3 rounded-lg" style={{ backgroundColor: '#fdf0f0', color: '#8b3a3a', border: '1px solid #d4a0a0' }}>
              {error}
            </div>
          )}

          {!editing ? (
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl p-4" style={{ backgroundColor: '#FBEAD6', border: '1px solid #6B755622' }}>
                <p className="text-xs font-medium uppercase tracking-wide" style={{ color: '#6B7556aa' }}>Full Name</p>
                <p className="text-sm sm:text-base font-semibold mt-1 break-words" style={{ color: '#6B7556' }}>{user?.name}</p>
              </div>

              <div className="rounded-xl p-4" style={{ backgroundColor: '#FBEAD6', border: '1px solid #6B755622' }}>
                <p className="text-xs font-medium uppercase tracking-wide" style={{ color: '#6B7556aa' }}>Role</p>
                <p className="text-sm sm:text-base font-semibold mt-1" style={{ color: '#6B7556' }}>
                  {isPatient ? 'Patient' : 'Doctor'}
                </p>
              </div>

              {isPatient && (
                <div className="rounded-xl p-4" style={{ backgroundColor: '#FBEAD6', border: '1px solid #6B755622' }}>
                  <p className="text-xs font-medium uppercase tracking-wide" style={{ color: '#6B7556aa' }}>Patient DOB</p>
                  <p className="text-sm sm:text-base font-semibold mt-1" style={{ color: '#6B7556' }}>
                    {formatDobDisplay(user?.dob)}
                  </p>
                  {!user?.dob && (
                    <button
                      type="button"
                      onClick={startEditing}
                      className="text-xs underline mt-1"
                      style={{ color: '#6B7556' }}
                    >
                      Add Date of Birth
                    </button>
                  )}
                </div>
              )}

              {!isPatient && user?.dob && (
                <div className="rounded-xl p-4" style={{ backgroundColor: '#FBEAD6', border: '1px solid #6B755622' }}>
                  <p className="text-xs font-medium uppercase tracking-wide" style={{ color: '#6B7556aa' }}>Date of Birth</p>
                  <p className="text-sm sm:text-base font-semibold mt-1" style={{ color: '#6B7556' }}>
                    {formatDobDisplay(user?.dob)}
                  </p>
                </div>
              )}

              <div className="rounded-xl p-4" style={{ backgroundColor: '#FBEAD6', border: '1px solid #6B755622' }}>
                <p className="text-xs font-medium uppercase tracking-wide" style={{ color: '#6B7556aa' }}>Email</p>
                <p className="text-sm sm:text-base font-semibold mt-1 break-all" style={{ color: '#6B7556' }}>{user?.email}</p>
              </div>

              {user?.gender && (
                <div className="rounded-xl p-4" style={{ backgroundColor: '#FBEAD6', border: '1px solid #6B755622' }}>
                  <p className="text-xs font-medium uppercase tracking-wide" style={{ color: '#6B7556aa' }}>Gender</p>
                  <p className="text-sm sm:text-base font-semibold mt-1 capitalize" style={{ color: '#6B7556' }}>{user.gender}</p>
                </div>
              )}

              {user?.age !== undefined && user?.age !== null && (
                <div className="rounded-xl p-4" style={{ backgroundColor: '#FBEAD6', border: '1px solid #6B755622' }}>
                  <p className="text-xs font-medium uppercase tracking-wide" style={{ color: '#6B7556aa' }}>Age</p>
                  <p className="text-sm sm:text-base font-semibold mt-1" style={{ color: '#6B7556' }}>{user.age} years</p>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSave} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium mb-1" style={{ color: '#6B7556' }}>Full Name</label>
                  <input
                    type="text"
                    required
                    className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none"
                    style={inputStyle}
                    value={form.name}
                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#6B7556' }}>
                    {isPatient ? 'Patient DOB' : 'Date of Birth'}
                  </label>
                  <input
                    type="date"
                    max={getTodayDateString()}
                    className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none"
                    style={inputStyle}
                    value={form.dob}
                    onChange={e => setForm(p => ({ ...p, dob: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#6B7556' }}>Gender</label>
                  <select
                    className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none"
                    style={inputStyle}
                    value={form.gender}
                    onChange={e => setForm(p => ({ ...p, gender: e.target.value }))}
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                {!isPatient && (
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium mb-1" style={{ color: '#6B7556' }}>Specialization</label>
                    <input
                      type="text"
                      className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none"
                      style={inputStyle}
                      value={form.specialization}
                      onChange={e => setForm(p => ({ ...p, specialization: e.target.value }))}
                    />
                  </div>
                )}
              </div>
              <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setEditing(false); setError(''); }}
                  className="px-4 py-2 rounded-lg text-sm font-medium"
                  style={{ backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B755655' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
                  style={{ backgroundColor: '#6B7556', color: '#FBEAD6' }}
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          )}

          {/* Delete Account Section */}
          <div className="mt-8 pt-6" style={{ borderTop: '1px solid #6B755633' }}>
            {!confirmDelete ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold" style={{ color: '#8b3a3a' }}>Danger Zone</h2>
                  <p className="text-xs mt-0.5" style={{ color: '#6B7556aa' }}>
                    Permanently delete your account and all associated data.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { setConfirmDelete(true); setError(''); setSuccess(''); }}
                  className="w-full sm:w-auto px-4 py-2 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90"
                  style={{ backgroundColor: '#fdf0f0', color: '#8b3a3a', border: '1px solid #d4a0a0' }}
                >
                  Delete My Account
                </button>
              </div>
            ) : (
              <div className="rounded-xl p-4" style={{ backgroundColor: '#fdf0f0', border: '1px solid #d4a0a0' }}>
                <p className="text-sm font-semibold" style={{ color: '#8b3a3a' }}>
                  Are you sure you want to delete your account?
                </p>
                <p className="text-xs mt-1" style={{ color: '#8b3a3acc' }}>
                  This will permanently delete your profile, reports, medicines, and appointments. This action cannot be undone.
                </p>
                <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 mt-4">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setConfirmDelete(false)}
                    className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                    style={{ backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B755655' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDeleteAccount}
                    className="px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
                    style={{ backgroundColor: '#8b3a3a', color: '#FBEAD6' }}
                  >
                    {deleting ? 'Deleting...' : 'Yes, Delete My Account'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
