import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

function StatusBadge({ status }) {
  const styles = {
    completed: { backgroundColor: '#6B755622', color: '#6B7556', border: '1px solid #6B755555' },
    pending:   { backgroundColor: '#E5BCA966', color: '#6B7556', border: '1px solid #E5BCA9' },
  };
  return <span className="text-xs px-2 py-0.5 rounded-full font-medium shrink-0" style={styles[status] || styles.pending}>{status}</span>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/reports').then(r => setReports(r.data.reports)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen pb-24 sm:pb-8" style={{backgroundColor: '#FBEAD6'}}>
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold" style={{color: '#6B7556'}}>My Reports</h1>
            <p className="text-xs sm:text-sm mt-1 truncate" style={{color: '#6B7556aa'}}>Welcome back, {user?.name}</p>
          </div>
          {user?.role === 'patient' && (
            <Link to="/upload" className="w-full sm:w-auto text-center px-4 py-2.5 sm:py-2 rounded-lg text-sm font-medium transition-colors" style={{backgroundColor: '#6B7556', color: '#FBEAD6'}}>
              + Upload Report
            </Link>
          )}
        </div>

        {loading ? (
          <div className="text-center py-20" style={{color: '#6B7556aa'}}>Loading reports...</div>
        ) : reports.length === 0 ? (
          <div className="text-center py-16 sm:py-20">
            <div className="text-6xl mb-4">📋</div>
            <p className="text-lg" style={{color: '#6B7556aa'}}>No reports yet</p>
            <Link to="/upload" className="mt-4 inline-block px-6 py-2 rounded-lg text-sm font-medium" style={{backgroundColor: '#6B7556', color: '#FBEAD6'}}>Upload your first report</Link>
          </div>
        ) : (
          <div className="grid gap-3 sm:gap-4">
            {reports.map(r => (
              <Link key={r._id} to={`/reports/${r._id}`} className="rounded-xl p-4 sm:p-5 flex items-center justify-between gap-3 transition-all hover:opacity-90" style={{backgroundColor: '#E5BCA9', border: '1px solid #6B755533'}}>
                <div className="min-w-0">
                  <h3 className="font-semibold break-words" style={{color: '#6B7556'}}>{r.title}</h3>
                  <p className="text-xs sm:text-sm mt-1" style={{color: '#6B7556aa'}}>{new Date(r.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                </div>
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                  <StatusBadge status={r.aiSummary?.startsWith('AI summary is pending') ? 'pending' : 'completed'} />
                  <span style={{color: '#6B7556'}} className="text-lg">→</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
