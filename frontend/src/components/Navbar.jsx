import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const patientLinks = [
  { to: '/dashboard', label: 'Reports' },
  { to: '/upload', label: 'Upload' },
  { to: '/chat', label: 'AI Chat' },
  { to: '/appointments', label: 'Appointments' },
  { to: '/medicines', label: 'Medicines' },
];

const doctorLinks = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/upload', label: 'Upload' },
  { to: '/appointments', label: 'Appointments' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuPath, setMenuPath] = useState(null);
  const menuOpen = menuPath === location.pathname;
  const setMenuOpen = (next) => {
    const open = typeof next === 'function' ? next(menuOpen) : next;
    setMenuPath(open ? location.pathname : null);
  };
  const links = user?.role === 'doctor' ? doctorLinks : patientLinks;

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  const isProfileActive = location.pathname === '/profile';

  return (
    <nav className="sticky top-0 z-50" style={{ backgroundColor: '#6B7556', borderBottom: '1px solid #5a6347' }}>
      <div className="px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <Link to="/dashboard" className="text-lg sm:text-xl font-bold shrink-0" style={{ color: '#FBEAD6' }}>
          Health AI
        </Link>

        {/* Desktop navigation */}
        <div className="hidden md:flex items-center gap-4 lg:gap-6 min-w-0">
          {links.map(l => (
            <Link
              key={l.to}
              to={l.to}
              className="text-sm font-medium transition-colors whitespace-nowrap"
              style={{ color: location.pathname === l.to ? '#FBEAD6' : '#E5BCA9' }}
            >
              {l.label}
            </Link>
          ))}
          <div className="flex items-center gap-3 ml-2 pl-4" style={{ borderLeft: '1px solid #5a6347' }}>
            <Link
              to="/profile"
              title="View Profile"
              className="flex items-center gap-1.5 text-sm font-medium px-2.5 py-1 rounded-full transition-opacity hover:opacity-90 max-w-[160px]"
              style={{
                backgroundColor: isProfileActive ? '#FBEAD6' : '#5a6347',
                color: isProfileActive ? '#6B7556' : '#FBEAD6',
              }}
            >
              <span className="truncate">{user?.name}</span>
            </Link>
            <button onClick={handleLogout} className="text-sm font-medium whitespace-nowrap hover:underline" style={{ color: '#FBEAD6' }}>
              Logout
            </button>
          </div>
        </div>

        {/* Mobile controls */}
        <div className="flex md:hidden items-center gap-2 min-w-0">
          <Link
            to="/profile"
            className="text-xs font-medium px-2.5 py-1 rounded-full truncate max-w-[120px]"
            style={{
              backgroundColor: isProfileActive ? '#FBEAD6' : '#5a6347',
              color: isProfileActive ? '#6B7556' : '#FBEAD6',
            }}
          >
            {user?.name || 'Profile'}
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(o => !o)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="p-2 rounded-lg"
            style={{ color: '#FBEAD6', backgroundColor: '#5a6347' }}
          >
            {menuOpen ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile dropdown menu */}
      {menuOpen && (
        <div className="md:hidden px-4 pb-4 pt-2 flex flex-col gap-1" style={{ backgroundColor: '#6B7556', borderTop: '1px solid #5a6347' }}>
          {links.map(l => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setMenuOpen(false)}
              className="px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
              style={{
                backgroundColor: location.pathname === l.to ? '#5a6347' : 'transparent',
                color: location.pathname === l.to ? '#FBEAD6' : '#E5BCA9',
              }}
            >
              {l.label}
            </Link>
          ))}
          <Link
            to="/profile"
            onClick={() => setMenuOpen(false)}
            className="px-3 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-between"
            style={{
              backgroundColor: isProfileActive ? '#5a6347' : 'transparent',
              color: isProfileActive ? '#FBEAD6' : '#E5BCA9',
            }}
          >
            <span>Profile ({user?.name})</span>
            <span className="text-xs px-2 py-0.5 rounded-full capitalize" style={{ backgroundColor: '#FBEAD6', color: '#6B7556' }}>
              {user?.role}
            </span>
          </Link>
          <button
            onClick={handleLogout}
            className="mt-1 px-3 py-2.5 rounded-lg text-sm font-semibold text-left"
            style={{ backgroundColor: '#5a6347', color: '#FBEAD6' }}
          >
            Logout
          </button>
        </div>
      )}
    </nav>
  );
}
