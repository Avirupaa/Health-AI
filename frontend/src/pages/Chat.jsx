import { useState, useRef, useEffect } from 'react';
import api from '../lib/api';
import Navbar from '../components/Navbar';
import ReactMarkdown from 'react-markdown';

const SAMPLE_TERMS = ['Hemoglobin', 'Microcytic', 'Lipid Profile'];

function Message({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div
        className={`max-w-[90%] sm:max-w-[80%] rounded-2xl px-4 py-3 text-sm break-words overflow-hidden ${
          isUser
            ? 'bg-[#6B7556] text-[#FBEAD6] rounded-br-md shadow-sm'
            : 'bg-[#FBEAD6] border border-[#6B7556]/25 text-[#4a523b] rounded-bl-md'
        }`}
      >
        {isUser ? (
          msg.content
        ) : (
          <div className="prose-medical text-sm max-w-none overflow-x-auto">
            <ReactMarkdown>{msg.content}</ReactMarkdown>
          </div>
        )}
        {msg.sources?.length > 0 && (
          <div className="mt-3 pt-2.5 border-t border-[#6B7556]/20 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7556]/80">Sources</p>
            {msg.sources.map((s, i) => (
              <div key={i} className="text-xs text-[#6B7556]/85 break-words flex items-center gap-1.5">
                <span>📄</span>
                <span>{s.reportTitle}</span>
                <span>•</span>
                <span>{new Date(s.reportDate).toLocaleDateString()}</span>
                <span className="px-1.5 py-0.5 rounded-full bg-[#E5BCA9] text-[#4a523b] font-semibold text-[10px]">
                  {(s.similarityScore * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Chat() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hello! I'm your medical report assistant. Ask me anything about your uploaded reports." },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [term, setTerm] = useState('');
  const [explanation, setExplanation] = useState('');
  const [explaining, setExplaining] = useState(false);
  const bottomRef = useRef();

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const question = input.trim();
    setInput('');
    setMessages(p => [...p, { role: 'user', content: question }]);
    setLoading(true);
    try {
      const { data } = await api.post('/ai/chat', { question });
      setMessages(p => [...p, { role: 'assistant', content: data.answer, sources: data.sources }]);
    } catch (err) {
      setMessages(p => [...p, { role: 'assistant', content: `Error: ${err.response?.data?.message || 'Something went wrong'}` }]);
    } finally {
      setLoading(false);
    }
  };

  const explainTerm = async (e, customTerm) => {
    if (e) e.preventDefault();
    const query = (customTerm ?? term).trim();
    if (!query) return;
    if (customTerm) setTerm(customTerm);
    setExplaining(true);
    setExplanation('');
    try {
      const { data } = await api.post('/ai/explain-term', { term: query });
      setExplanation(data.explanation);
    } catch {
      setExplanation('Failed to explain term.');
    } finally {
      setExplaining(false);
    }
  };

  return (
    <div className="app-canvas pb-24 sm:pb-10">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-8 grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
        <div className="lg:col-span-2 card-surface rounded-3xl flex flex-col h-[min(65dvh,560px)] min-h-[280px] lg:h-[calc(100dvh-140px)] overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#6B7556]/20 flex flex-wrap items-center justify-between gap-2 bg-[#E5BCA9]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FBEAD6] text-[#6B7556] flex items-center justify-center text-lg border border-[#6B7556]/20">
                🩺
              </div>
              <div>
                <h2 className="font-display font-bold text-[#3b422e] text-base">AI Report Chat</h2>
                <p className="text-xs text-[#6B7556]/85">Answers grounded in your uploaded reports</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#eaf4ea] text-[#3a5230] border border-[#6B7556]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#6B7556]" />
              Online
            </span>
          </div>

          <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 bg-[#E5BCA9]/45">
            {messages.map((m, i) => <Message key={i} msg={m} />)}
            {loading && (
              <div className="flex justify-start mb-4">
                <div className="rounded-2xl px-4 py-3 text-sm bg-[#FBEAD6] border border-[#6B7556]/25 text-[#6B7556] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6B7556] animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6B7556] animate-bounce [animation-delay:0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6B7556] animate-bounce [animation-delay:0.3s]" />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={sendMessage} className="px-3.5 sm:px-5 py-3.5 flex gap-2 sm:gap-3 border-t border-[#6B7556]/20 bg-[#E5BCA9]">
            <input
              type="text"
              placeholder="Ask about your reports..."
              className="input-modern flex-1 min-w-0"
              value={input}
              onChange={e => setInput(e.target.value)}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="shrink-0 px-5 py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] disabled:opacity-50 transition-colors shadow-sm"
            >
              Send
            </button>
          </form>
        </div>

        <div className="card-surface rounded-3xl p-5 h-fit">
          <div className="flex items-center gap-2.5 mb-1">
            <span className="text-lg">📖</span>
            <h3 className="font-display font-bold text-[#3b422e]">Term Explainer</h3>
          </div>
          <p className="text-xs text-[#6B7556]/85 mb-4">Get plain-English explanations of medical terms</p>
          <form onSubmit={explainTerm} className="space-y-3">
            <input
              type="text"
              placeholder="e.g. Microcytic hypochromic"
              className="input-modern"
              value={term}
              onChange={e => setTerm(e.target.value)}
            />
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_TERMS.map(sample => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => explainTerm(null, sample)}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-[#FBEAD6] text-[#6B7556] border border-[#6B7556]/25 font-medium hover:bg-[#fff5ea] transition-colors"
                >
                  {sample}
                </button>
              ))}
            </div>
            <button
              type="submit"
              disabled={explaining || !term.trim()}
              className="w-full py-2.5 rounded-xl text-sm font-semibold text-[#FBEAD6] bg-[#6B7556] hover:bg-[#5a6347] disabled:opacity-50 transition-colors shadow-sm"
            >
              {explaining ? 'Explaining...' : 'Explain Term'}
            </button>
          </form>
          {explanation && (
            <div className="mt-4 text-sm p-3.5 rounded-2xl leading-relaxed break-words bg-[#FBEAD6] text-[#4a523b] border border-[#6B7556]/25">
              {explanation}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
