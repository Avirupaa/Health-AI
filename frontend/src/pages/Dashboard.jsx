import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/useAuth';

function StatusBadge({ status }) {
  const isDone = status === 'completed';
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-semibold shrink-0 border ${
        isDone
          ? 'bg-[#eaf4ea] text-[#3a5230] border-[#6B7556]'
          : 'bg-[#fffbe6] text-[#a07c00] border-[#e6c84a]'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${isDone ? 'bg-[#6B7556]' : 'bg-[#a07c00]'}`} />
      {isDone ? 'completed' : 'pending'}
    </span>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    api.get('/reports').then(r => setReports(r.data.reports)).finally(() => setLoading(false));
  }, []);

  const deleteReport = async (e, id) => {
    e.preventDefault();
    if (deletingId === id) return;
    setDeletingId(id);
    try {
      await api.delete(`/reports/${id}`);
      setReports(p => p.filter(r => r._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeletingId(null);
    }
  };

  const completedCount = reports.filter(
    r => Boolean(r.aiSummary) && !r.aiSummary.startsWith('AI summary is pending') && !r.aiSummary.startsWith('Summary pending')
  ).length;
  const pendingCount = reports.length - completedCount;

  return (
    <div className="app-canvas pb-24 sm:pb-10">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-9">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#6B7556]">
              My Reports
            </h1>
            <p className="text-sm text-[#6B7556]/80 mt-1 truncate">
              Welcome back, <span className="font-semibold text-[#4a523b]">{user?.name}</span>
            </p>
          </div>
          {user?.role === 'patient' && (
            <Link
              to="/upload"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] transition-colors shadow-sm"
            >
              <span>+</span> Upload Report
            </Link>
          )}
        </div>

        {!loading && reports.length > 0 && (
          <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-6">
            <div className="card-surface rounded-2xl p-2.5 sm:p-4">
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-[#6B7556]/80 truncate">Total</p>
              <p className="font-display text-lg sm:text-2xl font-bold text-[#3b422e] mt-0.5">{reports.length}</p>
            </div>
            <div className="card-surface rounded-2xl p-2.5 sm:p-4">
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-[#6B7556]/80 truncate">Completed</p>
              <p className="font-display text-lg sm:text-2xl font-bold text-[#3a5230] mt-0.5">{completedCount}</p>
            </div>
            <div className="card-surface rounded-2xl p-2.5 sm:p-4">
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-[#6B7556]/80 truncate">Pending</p>
              <p className="font-display text-lg sm:text-2xl font-bold text-[#a07c00] mt-0.5">{pendingCount}</p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="grid gap-3">
            {[1, 2, 3].map(n => (
              <div key={n} className="card-surface rounded-2xl p-5 animate-pulse flex items-center justify-between">
                <div className="space-y-2 w-2/3">
                  <div className="h-4 bg-[#FBEAD6]/70 rounded w-1/2" />
                  <div className="h-3 bg-[#FBEAD6]/50 rounded w-1/3" />
                </div>
                <div className="h-6 w-20 bg-[#FBEAD6]/70 rounded-full" />
              </div>
            ))}
          </div>
        ) : reports.length === 0 ? (
          <div className="card-surface rounded-3xl text-center py-14 sm:py-20 px-6">
            <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-3xl bg-[#FBEAD6] border border-[#6B7556]/25 mb-4">
              📋
            </div>
            <h2 className="font-display text-lg font-bold text-[#4a523b]">No reports yet</h2>
            <p className="text-sm text-[#6B7556]/85 mt-1 max-w-sm mx-auto">
              Upload a digital PDF medical report to get an instant AI summary and ask follow-up questions.
            </p>
            <Link
              to="/upload"
              className="mt-5 inline-flex items-center justify-center px-6 py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] transition-colors shadow-sm"
            >
              Upload your first report
            </Link>
          </div>
        ) : (
          <div className="grid gap-3">
            {reports.map(r => {
              const isCompleted = Boolean(r.aiSummary) && !r.aiSummary.startsWith('AI summary is pending') && !r.aiSummary.startsWith('Summary pending');
              return (
                <div
                  key={r._id}
                  className="card-surface rounded-2xl flex items-center justify-between gap-2 sm:gap-3 transition-all hover:border-[#6B7556]/50 hover:shadow-md"
                >
                  {isCompleted && (
                    <button
                      type="button"
                      disabled={deletingId === r._id}
                      onClick={(e) => deleteReport(e, r._id)}
                      aria-label="Delete report"
                      title="Delete report"
                      className="shrink-0 ml-3 sm:ml-4 text-base px-2.5 py-2 rounded-xl leading-none bg-[#fdf0f0] text-[#8b3a3a] border border-[#d4a0a0] hover:opacity-85 transition-opacity disabled:opacity-40"
                    >
                      🗑️
                    </button>
                  )}
                  <Link
                    to={`/reports/${r._id}`}
                    className="flex-1 min-w-0 p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="hidden sm:flex w-10 h-10 rounded-xl bg-[#FBEAD6] text-[#6B7556] border border-[#6B7556]/20 items-center justify-center shrink-0">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2Z" />
                        </svg>
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-sm sm:text-base text-[#3b422e] break-words group-hover:text-[#6B7556] transition-colors">
                          {r.title}
                        </h3>
                        <p className="text-xs sm:text-sm mt-0.5 text-[#6B7556]/85">
                          {new Date(r.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 shrink-0">
                      <StatusBadge status={isCompleted ? 'completed' : 'pending'} />
                      <span className="text-[#6B7556] group-hover:translate-x-0.5 transition-transform text-base">
                        →
                      </span>
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
