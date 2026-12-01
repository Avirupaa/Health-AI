import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import Navbar from '../components/Navbar';

export default function Upload() {
  const navigate = useNavigate();
  const fileRef = useRef();
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);

  const handleFile = (f) => {
    if (f?.type !== 'application/pdf') { setError('Only PDF files are allowed.'); return; }
    setFile(f);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) { setError('Please select a PDF file.'); return; }
    setLoading(true);
    setError('');
    const fd = new FormData();
    fd.append('reportPdf', file);
    if (title.trim()) fd.append('title', title.trim());
    try {
      const { data } = await api.post('/reports/upload', fd);
      navigate(`/reports/${data.report._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-canvas pb-24 sm:pb-10">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="mb-6">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#6B7556]">
            Upload Medical Report
          </h1>
          <p className="text-sm text-[#6B7556]/85 mt-1">
            Upload a digital (text-based) PDF. Scanned image PDFs are not supported.
          </p>
        </div>

        <div className="card-surface rounded-3xl p-5 sm:p-8">
          {error && (
            <div className="text-sm p-3.5 rounded-xl mb-6 bg-[#FBEAD6] text-[#8b3a3a] border border-[#d4a0a0]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#4a523b] mb-1.5">
                Report Title (optional)
              </label>
              <input
                type="text"
                placeholder="e.g. CBC & Lipid Profile Nov 2026"
                className="input-modern"
                value={title}
                onChange={e => setTitle(e.target.value)}
              />
            </div>

            <div
              className={`border-2 border-dashed rounded-2xl p-6 sm:p-10 text-center cursor-pointer transition-all ${
                dragging
                  ? 'border-[#6B7556] bg-[#FBEAD6]'
                  : 'border-[#6B7556]/40 bg-[#FBEAD6]/75 hover:border-[#6B7556] hover:bg-[#FBEAD6]'
              }`}
              onClick={() => fileRef.current.click()}
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={e => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
            >
              <input ref={fileRef} type="file" accept=".pdf,application/pdf" className="hidden" onChange={e => handleFile(e.target.files[0])} />
              {file ? (
                <div className="space-y-2">
                  <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-2xl bg-[#E5BCA9] border border-[#6B7556]/25">
                    📄
                  </div>
                  <p className="font-semibold text-[#3b422e] break-all">{file.name}</p>
                  <p className="text-xs text-[#6B7556]">{(file.size / 1024 / 1024).toFixed(2)} MB • PDF Document</p>
                  <button
                    type="button"
                    onClick={e => { e.stopPropagation(); setFile(null); }}
                    className="mt-2 inline-flex px-3 py-1 rounded-full text-xs font-semibold bg-[#fdf0f0] text-[#8b3a3a] border border-[#d4a0a0] hover:opacity-85 transition-opacity"
                  >
                    Remove file
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center bg-[#E5BCA9] text-[#6B7556]">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 16a4 4 0 0 1-.88-7.903A5 5 0 1 1 15.9 6L16 6a5 5 0 0 1 1 9.9M15 13l-3-3m0 0-3 3m3-3v12" />
                    </svg>
                  </div>
                  <p className="font-medium text-sm sm:text-base text-[#4a523b]">
                    Drop your PDF here or <span className="text-[#6B7556] font-semibold underline">browse</span>
                  </p>
                  <p className="text-xs text-[#6B7556]/75">Max 10 MB</p>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !file}
              className="w-full py-3 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] disabled:opacity-50 transition-colors shadow-sm"
            >
              {loading ? 'Uploading & Analyzing...' : 'Upload & Generate Summary'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
