import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import api from '../lib/api';
import Navbar from '../components/Navbar';

export default function ReportDetail() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState('');

  const fetchReport = () => api.get(`/reports/${id}`).then(r => setReport(r.data.report)).catch(() => setError('Report not found')).finally(() => setLoading(false));

  useEffect(() => { fetchReport(); }, [id]);

  const retrySummary = async () => {
    setRetrying(true);
    try {
      const { data } = await api.post(`/reports/${id}/summarize`);
      setReport(data.report);
    } catch (err) {
      setError(err.response?.data?.message || 'Retry failed');
    } finally {
      setRetrying(false);
    }
  };

  const isPending = report?.aiSummary?.startsWith('AI summary is pending') || report?.aiSummary === 'Summary pending...';

  if (loading) return <div className="min-h-screen" style={{backgroundColor: '#FBEAD6'}}><Navbar /><div className="text-center py-20" style={{color: '#6B7556aa'}}>Loading...</div></div>;
  if (error) return <div className="min-h-screen" style={{backgroundColor: '#FBEAD6'}}><Navbar /><div className="text-center py-20 px-4" style={{color: '#6B7556'}}>{error}</div></div>;

  return (
    <div className="min-h-screen pb-24 sm:pb-8" style={{backgroundColor: '#FBEAD6'}}>
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <Link to="/dashboard" className="text-sm hover:underline mb-4 sm:mb-6 inline-block" style={{color: '#6B7556'}}>← Back to Reports</Link>

        <div className="rounded-2xl p-4 sm:p-6 mb-4 sm:mb-6" style={{backgroundColor: '#E5BCA9', border: '1px solid #6B755533'}}>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold break-words" style={{color: '#6B7556'}}>{report.title}</h1>
              <p className="text-xs sm:text-sm mt-1" style={{color: '#6B7556aa'}}>{new Date(report.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>
            <button
              onClick={() => {
                const token = localStorage.getItem('token');
                fetch(`/api/reports/${id}/pdf-url`, { headers: { Authorization: `Bearer ${token}` } })
                  .then(res => res.blob())
                  .then(blob => {
                    const url = URL.createObjectURL(blob);
                    window.open(url, '_blank');
                  })
                  .catch(() => alert('Could not open report. Please try again.'));
              }}
              className="w-full sm:w-auto shrink-0 text-sm px-4 py-2 rounded-lg transition-colors"
              style={{backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B755555'}}
            >
              View Report ↗
            </button>
          </div>
        </div>

        <div className="rounded-2xl p-4 sm:p-6" style={{backgroundColor: '#E5BCA9', border: '1px solid #6B755533'}}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-semibold" style={{color: '#6B7556'}}>AI Summary</h2>
            {isPending && (
              <button onClick={retrySummary} disabled={retrying} className="text-sm px-4 py-1.5 rounded-lg disabled:opacity-50 transition-colors" style={{backgroundColor: '#6B7556', color: '#FBEAD6'}}>
                {retrying ? 'Generating...' : 'Generate Summary'}
              </button>
            )}
          </div>
          {isPending ? (
            <div className="text-sm p-4 rounded-lg break-words" style={{backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B755533'}}>{report.aiSummary}</div>
          ) : (
            <div className="prose prose-sm max-w-none overflow-x-auto break-words" style={{color: '#6B7556'}}>
              <ReactMarkdown>{report.aiSummary}</ReactMarkdown>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
