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
    <div className="min-h-screen pb-24 sm:pb-8" style={{backgroundColor: '#FBEAD6'}}>
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <h1 className="text-xl sm:text-2xl font-bold mb-2" style={{color: '#6B7556'}}>Upload Medical Report</h1>
        <p className="text-xs sm:text-sm mb-6 sm:mb-8" style={{color: '#6B7556aa'}}>Upload a digital (text-based) PDF. Scanned image PDFs are not supported.</p>

        {error && <div className="text-sm p-3 rounded-lg mb-6" style={{backgroundColor: '#E5BCA9', color: '#6B7556', border: '1px solid #6B7556'}}>{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-1" style={{color: '#6B7556'}}>Report Title (optional)</label>
            <input
              type="text"
              placeholder="e.g. CBC & Lipid Profile Nov 2026"
              className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none"
              style={{backgroundColor: '#E5BCA9', border: '1px solid #6B755555', color: '#6B7556'}}
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
          </div>

          <div
            className="border-2 border-dashed rounded-xl p-6 sm:p-10 text-center cursor-pointer transition-colors"
            style={{borderColor: dragging ? '#6B7556' : '#6B755555', backgroundColor: dragging ? '#E5BCA9' : '#FBEAD6'}}
            onClick={() => fileRef.current.click()}
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={e => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
          >
            <input ref={fileRef} type="file" accept=".pdf,application/pdf" className="hidden" onChange={e => handleFile(e.target.files[0])} />
            {file ? (
              <div>
                <div className="text-4xl mb-2">📄</div>
                <p className="font-medium break-all" style={{color: '#6B7556'}}>{file.name}</p>
                <p className="text-sm mt-1" style={{color: '#6B7556aa'}}>{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                <button type="button" onClick={e => { e.stopPropagation(); setFile(null); }} className="mt-3 text-xs hover:underline" style={{color: '#6B7556'}}>Remove</button>
              </div>
            ) : (
              <div>
                <div className="text-4xl mb-2">☁️</div>
                <p className="font-medium text-sm sm:text-base" style={{color: '#6B7556aa'}}>Drop your PDF here or click to browse</p>
                <p className="text-xs sm:text-sm mt-1" style={{color: '#6B755566'}}>Max 10 MB</p>
              </div>
            )}
          </div>

          <button
            type="submit" disabled={loading || !file}
            className="w-full py-3 rounded-lg font-medium disabled:opacity-50 transition-colors"
            style={{backgroundColor: '#6B7556', color: '#FBEAD6'}}
          >
            {loading ? 'Uploading & Analyzing...' : 'Upload & Generate Summary'}
          </button>
        </form>
      </div>
    </div>
  );
}
