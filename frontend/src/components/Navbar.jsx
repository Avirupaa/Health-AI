import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import BrandMark from './BrandMark';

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
  const { user } = useAuth();
  const location = useLocation();
  const [menuPath, setMenuPath] = useState(null);
  const menuOpen = menuPath === location.pathname;
  const setMenuOpen = (next) => {
    const open = typeof next === 'function' ? next(menuOpen) : next;
    setMenuPath(open ? location.pathname : null);
  };
  const links = user?.role === 'doctor' ? doctorLinks : patientLinks;

  const isProfileActive = location.pathname === '/profile';
  const initials = (user?.name || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('');

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-md bg-[#6B7556]/95 border-b border-[#5a6347] shadow-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link to="/dashboard" className="flex items-center gap-2.5 shrink-0">
          <BrandMark size={32} inverted />
          <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#FBEAD6]">
            Health AI
          </span>
        </Link>

        {/* Desktop navigation */}
        <div className="hidden md:flex items-center gap-1 lg:gap-2 min-w-0">
          {links.map(l => {
            const active = location.pathname === l.to;
            return (
              <Link
                key={l.to}
                to={l.to}
                className={`px-2.5 lg:px-3.5 py-1.5 rounded-full text-xs lg:text-sm font-medium transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#FBEAD6] text-[#6B7556] shadow-sm font-semibold'
                    : 'text-[#E5BCA9] hover:text-[#FBEAD6] hover:bg-[#5a6347]/70'
                }`}
              >
                {l.label}
              </Link>
            );
          })}

          <div className="flex items-center ml-1.5 lg:ml-2 pl-2.5 lg:pl-3 border-l border-[#5a6347]">
            <Link
              to="/profile"
              title="View Profile"
              className={`flex items-center gap-2 pl-1.5 pr-2.5 lg:pr-3 py-1 rounded-full text-xs lg:text-sm font-medium transition-all max-w-[125px] lg:max-w-[175px] border ${
                isProfileActive
                  ? 'bg-[#FBEAD6] text-[#6B7556] border-[#FBEAD6] shadow-sm font-semibold'
                  : 'bg-[#5a6347] text-[#FBEAD6] border-[#FBEAD6]/20 hover:border-[#FBEAD6]/50'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                  isProfileActive ? 'bg-[#6B7556] text-[#FBEAD6]' : 'bg-[#E5BCA9] text-[#4a523b]'
                }`}
              >
                {initials}
              </span>
              <span className="truncate">{user?.name}</span>
            </Link>
          </div>
        </div>

        {/* Mobile controls */}
        <div className="flex md:hidden items-center gap-1.5 min-w-0">
          <Link
            to="/profile"
            className={`flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full text-xs font-medium max-w-[105px] sm:max-w-[140px] border transition-colors ${
              isProfileActive
                ? 'bg-[#FBEAD6] text-[#6B7556] border-[#FBEAD6]'
                : 'bg-[#5a6347] text-[#FBEAD6] border-[#FBEAD6]/20'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                isProfileActive ? 'bg-[#6B7556] text-[#FBEAD6]' : 'bg-[#E5BCA9] text-[#4a523b]'
              }`}
            >
              {initials}
            </span>
            <span className="truncate">{user?.name || 'Profile'}</span>
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(o => !o)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="p-2 rounded-xl bg-[#5a6347] text-[#FBEAD6] hover:bg-[#4e563d] transition-colors shrink-0"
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
        <div className="md:hidden px-4 pb-4 pt-2 flex flex-col gap-1 bg-[#6B7556] border-t border-[#5a6347] max-h-[calc(100dvh-4rem)] overflow-y-auto">
          {links.map(l => {
            const active = location.pathname === l.to;
            return (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setMenuOpen(false)}
                className={`px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#FBEAD6] text-[#6B7556] font-semibold'
                    : 'text-[#E5BCA9] hover:bg-[#5a6347] hover:text-[#FBEAD6]'
                }`}
              >
                {l.label}
              </Link>
            );
          })}
          <Link
            to="/profile"
            onClick={() => setMenuOpen(false)}
            className={`px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors flex items-center justify-between ${
              isProfileActive
                ? 'bg-[#FBEAD6] text-[#6B7556] font-semibold'
                : 'text-[#E5BCA9] hover:bg-[#5a6347] hover:text-[#FBEAD6]'
            }`}
          >
            <span className="truncate">Profile ({user?.name})</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full capitalize font-semibold ${
                isProfileActive ? 'bg-[#6B7556] text-[#FBEAD6]' : 'bg-[#FBEAD6] text-[#6B7556]'
              }`}
            >
              {user?.role}
            </span>
          </Link>
        </div>
      )}
    </nav>
  );
}
