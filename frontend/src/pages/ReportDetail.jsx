import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import api from '../lib/api';
import Navbar from '../components/Navbar';
import { generateSummaryPdfBlob } from '../utils/pdfGenerator';

export default function ReportDetail() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/reports/${id}`)
      .then(r => setReport(r.data.report))
      .catch(() => setError('Report not found'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    return () => {
      if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
    };
  }, [pdfPreviewUrl]);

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

  const handleViewPdf = () => {
    if (!report) return;
    const pdfBlob = generateSummaryPdfBlob(report);
    const url = URL.createObjectURL(pdfBlob);

    const opened = window.open(url, '_blank');
    if (opened) {
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } else {
      // Fallback if browser blocks popups (e.g. mobile in-app browsers)
      setPdfPreviewUrl(prev => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    }
  };

  const handleDownloadPdf = () => {
    if (!report) return;
    const pdfBlob = generateSummaryPdfBlob(report);
    const url = URL.createObjectURL(pdfBlob);
    const filename = `${(report.title || 'Medical_Report').replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const isPending = report?.aiSummary?.startsWith('AI summary is pending') || report?.aiSummary === 'Summary pending...';

  if (loading) {
    return (
      <div className="app-canvas">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#6B7556]/25 border-t-[#6B7556] animate-spin" />
          <p className="text-sm text-[#6B7556]">Loading report...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-canvas">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center">
          <div className="card-surface rounded-2xl p-8 inline-block">
            <p className="text-base font-medium text-[#8b3a3a]">{error}</p>
            <Link to="/dashboard" className="mt-4 inline-block text-sm font-semibold text-[#6B7556] hover:underline">
              ← Back to Reports
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const downloadFilename = `${(report.title || 'Medical_Report').replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;

  return (
    <div className="app-canvas pb-24 sm:pb-10">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-9">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6B7556] hover:underline mb-5"
        >
          ← Back to Reports
        </Link>

        <div className="card-surface rounded-3xl p-5 sm:p-7 mb-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-[#FBEAD6] text-[#6B7556] border border-[#6B7556]/20 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2Z" />
                </svg>
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-xl sm:text-2xl font-bold text-[#3b422e] break-words">
                  {report.title}
                </h1>
                <p className="text-xs sm:text-sm mt-1 text-[#6B7556]/85">
                  Uploaded {new Date(report.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto shrink-0">
              <button
                type="button"
                onClick={handleViewPdf}
                className="w-full sm:w-auto text-sm px-4 py-2.5 rounded-xl font-semibold bg-[#FBEAD6] text-[#6B7556] border border-[#6B7556]/35 hover:bg-[#fff5ea] transition-colors"
              >
                View Report PDF ↗
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="w-full sm:w-auto text-sm px-4 py-2.5 rounded-xl font-semibold bg-[#6B7556] text-[#FBEAD6] hover:bg-[#5a6347] transition-colors"
              >
                Download PDF
              </button>
            </div>
          </div>
        </div>

        <div className="card-surface rounded-3xl p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[#6B7556]/20">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#6B7556]" />
              <h2 className="font-display text-lg font-bold text-[#3b422e]">AI Summary</h2>
            </div>
            {isPending && (
              <button
                onClick={retrySummary}
                disabled={retrying}
                className="text-sm px-4 py-2 rounded-xl font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] disabled:opacity-50 transition-colors"
              >
                {retrying ? 'Generating...' : 'Generate Summary'}
              </button>
            )}
          </div>
          {isPending ? (
            <div className="text-sm p-4 rounded-2xl bg-[#FBEAD6] text-[#4a523b] border border-[#6B7556]/25 break-words">
              {report.aiSummary}
            </div>
          ) : (
            <div className="prose-medical text-sm sm:text-[15px] max-w-none overflow-x-auto break-words bg-[#FBEAD6]/65 rounded-2xl p-4 sm:p-6 border border-[#6B7556]/15">
              <ReactMarkdown>{report.aiSummary}</ReactMarkdown>
            </div>
          )}
        </div>
      </div>

      {pdfPreviewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 backdrop-blur-sm bg-black/50"
          onClick={e => { if (e.target === e.currentTarget) setPdfPreviewUrl(''); }}
        >
          <div className="card-surface rounded-3xl w-full max-w-4xl h-[85dvh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#6B7556]/20 bg-[#E5BCA9]">
              <h2 className="font-display font-bold text-sm sm:text-base text-[#3b422e] truncate">
                {report.title}
              </h2>
              <div className="flex items-center gap-2">
                <a
                  href={pdfPreviewUrl}
                  download={downloadFilename}
                  className="text-xs sm:text-sm px-3.5 py-1.5 rounded-xl font-semibold bg-[#6B7556] text-[#FBEAD6] hover:bg-[#5a6347] transition-colors"
                >
                  Download PDF
                </a>
                <button
                  type="button"
                  onClick={() => setPdfPreviewUrl('')}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#4a523b] hover:bg-[#FBEAD6] text-lg leading-none transition-colors"
                  aria-label="Close PDF preview"
                >
                  ×
                </button>
              </div>
            </div>
            <iframe
              src={pdfPreviewUrl}
              title={report.title}
              className="w-full flex-1 bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
