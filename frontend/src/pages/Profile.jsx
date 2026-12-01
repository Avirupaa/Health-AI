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
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || '',
    dob: toDateInputValue(user?.dob),
    gender: user?.gender || 'female',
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
      gender: user?.gender || 'female',
      specialization: user?.specialization || '',
    });
    setError('');
    setSuccess('');
    setConfirmLogout(false);
    setConfirmDelete(false);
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

  return (
    <div className="app-canvas pb-24 sm:pb-10">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="card-surface rounded-3xl overflow-hidden">
          {/* Profile header banner in olive sage */}
          <div
            className="h-16 sm:h-24 w-full"
            style={{ background: 'linear-gradient(135deg, #6B7556 0%, #5a6347 100%)' }}
          />

          <div className="px-4 sm:px-8 pb-6 sm:pb-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 pb-6 border-b border-[#6B7556]/20">
              <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                <div className="-mt-10 sm:-mt-14 w-14 h-14 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center text-lg sm:text-2xl font-bold shrink-0 bg-[#FBEAD6] text-[#6B7556] border-4 border-[#E5BCA9] shadow-md">
                  {initials}
                </div>
                <div className="min-w-0">
                  <h1 className="font-display text-xl sm:text-2xl font-bold text-[#3b422e] break-words">
                    {user?.name}
                  </h1>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="inline-block text-xs font-semibold px-3 py-0.5 rounded-full bg-[#6B7556] text-[#FBEAD6]">
                      {isPatient ? 'Patient' : 'Doctor'}
                    </span>
                    {user?.role === 'doctor' && user?.specialization && (
                      <span className="text-xs font-medium text-[#4a523b]">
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
                    className="w-full sm:w-auto px-4 py-2 rounded-xl text-sm font-semibold bg-[#FBEAD6] text-[#6B7556] border border-[#6B7556]/35 hover:bg-[#fff5ea] transition-colors"
                  >
                    Edit Profile
                  </button>
                )}
              </div>
            </div>

            {success && (
              <div className="mt-4 text-sm p-3.5 rounded-xl bg-[#eaf4ea] text-[#3a5230] border border-[#6B7556]">
                {success}
              </div>
            )}
            {error && (
              <div className="mt-4 text-sm p-3.5 rounded-xl bg-[#fdf0f0] text-[#8b3a3a] border border-[#d4a0a0]">
                {error}
              </div>
            )}

            {!editing ? (
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl p-4 bg-[#FBEAD6] border border-[#6B7556]/20">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7556]/80">Full Name</p>
                  <p className="text-sm sm:text-base font-semibold mt-1 text-[#3b422e] break-words">{user?.name}</p>
                </div>

                <div className="rounded-2xl p-4 bg-[#FBEAD6] border border-[#6B7556]/20">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7556]/80">Role</p>
                  <p className="text-sm sm:text-base font-semibold mt-1 text-[#3b422e]">
                    {isPatient ? 'Patient' : 'Doctor'}
                  </p>
                </div>

                {isPatient && (
                  <div className="rounded-2xl p-4 bg-[#FBEAD6] border border-[#6B7556]/20">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7556]/80">Patient DOB</p>
                    <p className="text-sm sm:text-base font-semibold mt-1 text-[#3b422e]">
                      {formatDobDisplay(user?.dob)}
                    </p>
                    {!user?.dob && (
                      <button
                        type="button"
                        onClick={startEditing}
                        className="text-xs font-semibold text-[#6B7556] underline mt-1"
                      >
                        Add Date of Birth
                      </button>
                    )}
                  </div>
                )}

                {!isPatient && user?.dob && (
                  <div className="rounded-2xl p-4 bg-[#FBEAD6] border border-[#6B7556]/20">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7556]/80">Date of Birth</p>
                    <p className="text-sm sm:text-base font-semibold mt-1 text-[#3b422e]">
                      {formatDobDisplay(user?.dob)}
                    </p>
                  </div>
                )}

                <div className="rounded-2xl p-4 bg-[#FBEAD6] border border-[#6B7556]/20">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7556]/80">Email</p>
                  <p className="text-sm sm:text-base font-semibold mt-1 text-[#3b422e] break-all">{user?.email}</p>
                </div>

                {user?.gender && (
                  <div className="rounded-2xl p-4 bg-[#FBEAD6] border border-[#6B7556]/20">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7556]/80">Gender</p>
                    <p className="text-sm sm:text-base font-semibold mt-1 text-[#3b422e] capitalize">{user.gender}</p>
                  </div>
                )}

                {user?.age !== undefined && user?.age !== null && (
                  <div className="rounded-2xl p-4 bg-[#FBEAD6] border border-[#6B7556]/20">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7556]/80">Age</p>
                    <p className="text-sm sm:text-base font-semibold mt-1 text-[#3b422e]">{user.age} years</p>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleSave} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      className="input-modern"
                      value={form.name}
                      onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                      {isPatient ? 'Patient DOB' : 'Date of Birth'}
                    </label>
                    <input
                      type="date"
                      max={getTodayDateString()}
                      className="input-modern"
                      value={form.dob}
                      onChange={e => setForm(p => ({ ...p, dob: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                      Gender
                    </label>
                    <select
                      className="input-modern"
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
                      <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                        Specialization
                      </label>
                      <input
                        type="text"
                        className="input-modern"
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
                    className="px-4 py-2.5 rounded-xl text-sm font-medium bg-[#FBEAD6] text-[#6B7556] border border-[#6B7556]/30 hover:bg-[#fff5ea] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] disabled:opacity-50 transition-colors shadow-sm"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}

            {/* Account Actions: Logout & Delete Account */}
            <div className="mt-8 pt-6 border-t border-[#6B7556]/20 space-y-4">
              {!confirmLogout ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl p-4 bg-[#FBEAD6] border border-[#6B7556]/20">
                  <div>
                    <h2 className="text-sm font-semibold text-[#3b422e]">Session</h2>
                    <p className="text-xs text-[#6B7556]/85 mt-0.5">
                      Sign out of your Health AI account on this device.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setConfirmLogout(true); setConfirmDelete(false); setError(''); setSuccess(''); }}
                    className="w-full sm:w-auto px-5 py-2 rounded-xl text-sm font-semibold bg-[#6B7556] text-[#FBEAD6] hover:bg-[#5a6347] transition-colors shadow-sm"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl p-4 bg-[#FBEAD6] border border-[#6B7556]/35">
                  <p className="text-sm font-semibold text-[#3b422e]">
                    Are you sure you want to logout?
                  </p>
                  <p className="text-xs text-[#6B7556]/85 mt-1">
                    You will need to sign in again to access your reports, appointments, and medicines.
                  </p>
                  <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 mt-4">
                    <button
                      type="button"
                      onClick={() => setConfirmLogout(false)}
                      className="px-4 py-2 rounded-xl text-sm font-medium bg-[#E5BCA9]/60 text-[#4a523b] border border-[#6B7556]/25 hover:bg-[#E5BCA9] transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#6B7556] text-[#FBEAD6] hover:bg-[#5a6347] transition-colors shadow-sm"
                    >
                      Yes, Logout
                    </button>
                  </div>
                </div>
              )}

              {!confirmDelete ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl p-4 bg-[#fdf0f0] border border-[#d4a0a0]">
                  <div>
                    <h2 className="text-sm font-semibold text-[#8b3a3a]">Danger Zone</h2>
                    <p className="text-xs text-[#8b3a3a]/85 mt-0.5">
                      Permanently delete your account and all associated data.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setConfirmDelete(true); setConfirmLogout(false); setError(''); setSuccess(''); }}
                    className="w-full sm:w-auto px-4 py-2 rounded-xl text-sm font-semibold bg-[#8b3a3a] text-[#FBEAD6] hover:opacity-90 transition-opacity"
                  >
                    Delete My Account
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl p-4 bg-[#fdf0f0] border border-[#d4a0a0]">
                  <p className="text-sm font-semibold text-[#8b3a3a]">
                    Are you sure you want to delete your account?
                  </p>
                  <p className="text-xs text-[#8b3a3a]/90 mt-1">
                    This will permanently delete your profile, reports, medicines, and appointments. This action cannot be undone.
                  </p>
                  <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 mt-4">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setConfirmDelete(false)}
                      className="px-4 py-2 rounded-xl text-sm font-medium bg-[#FBEAD6] text-[#6B7556] border border-[#6B7556]/30 hover:bg-[#fff5ea] disabled:opacity-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleDeleteAccount}
                      className="px-4 py-2 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#8b3a3a] hover:opacity-90 disabled:opacity-50 transition-opacity"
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
    </div>
  );
}
