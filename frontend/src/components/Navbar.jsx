import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const patientLinks = [
  { to: '/dashboard', label: 'Reports' },
  { to: '/upload', label: 'Upload' },
  { to: '/chat', label: 'AI Chat' },
  { to: '/appointments', label: 'Appointments' },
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
  const links = user?.role === 'doctor' ? doctorLinks : patientLinks;

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <nav className="px-6 py-3 flex items-center justify-between sticky top-0 z-50" style={{backgroundColor: '#6B7556', borderBottom: '1px solid #5a6347'}}>
      <Link to="/dashboard" className="text-xl font-bold" style={{color: '#FBEAD6'}}>Health AI</Link>
      <div className="flex items-center gap-6">
        {links.map(l => (
          <Link
            key={l.to}
            to={l.to}
            className="text-sm font-medium transition-colors"
            style={{color: location.pathname === l.to ? '#FBEAD6' : '#E5BCA9'}}
          >
            {l.label}
          </Link>
        ))}
        <div className="flex items-center gap-3 ml-4 pl-4" style={{borderLeft: '1px solid #5a6347'}}>
          <span className="text-sm" style={{color: '#E5BCA9'}}>{user?.name}</span>
          <button onClick={handleLogout} className="text-sm font-medium" style={{color: '#FBEAD6'}}>Logout</button>
        </div>
      </div>
    </nav>
  );
}
