import { useState, useRef, useEffect } from 'react';
import api from '../lib/api';
import Navbar from '../components/Navbar';
import ReactMarkdown from 'react-markdown';

function Message({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className="max-w-[90%] sm:max-w-[80%] rounded-2xl px-3.5 sm:px-4 py-3 text-sm break-words overflow-hidden" style={isUser
        ? {backgroundColor: '#6B7556', color: '#FBEAD6'}
        : {backgroundColor: '#E5BCA9', border: '1px solid #6B755533', color: '#6B7556'}}>
        {isUser ? msg.content : <div className="prose prose-sm max-w-none overflow-x-auto"><ReactMarkdown>{msg.content}</ReactMarkdown></div>}
        {msg.sources?.length > 0 && (
          <div className="mt-3 pt-3" style={{borderTop: '1px solid #6B755533'}}>
            <p className="text-xs font-medium mb-1" style={{color: '#6B7556aa'}}>Sources</p>
            {msg.sources.map((s, i) => (
              <div key={i} className="text-xs break-words" style={{color: '#6B7556aa'}}>
                📄 {s.reportTitle} — {new Date(s.reportDate).toLocaleDateString()} <span style={{color: '#6B7556'}}>({(s.similarityScore * 100).toFixed(0)}%)</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Chat() {
  const [messages, setMessages] = useState([{ role: 'assistant', content: "Hello! I'm your medical report assistant. Ask me anything about your uploaded reports." }]);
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

  const explainTerm = async (e) => {
    e.preventDefault();
    if (!term.trim()) return;
    setExplaining(true);
    setExplanation('');
    try {
      const { data } = await api.post('/ai/explain-term', { term: term.trim() });
      setExplanation(data.explanation);
    } catch (err) {
      setExplanation('Failed to explain term.');
    } finally {
      setExplaining(false);
    }
  };

  return (
    <div className="min-h-screen pb-24 sm:pb-8" style={{backgroundColor: '#FBEAD6'}}>
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-8 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2 rounded-2xl flex flex-col h-[65dvh] min-h-[380px] lg:h-[calc(100dvh-140px)]" style={{backgroundColor: '#E5BCA9', border: '1px solid #6B755533'}}>
          <div className="px-4 sm:px-5 py-3.5 sm:py-4" style={{borderBottom: '1px solid #6B755533'}}>
            <h2 className="font-semibold" style={{color: '#6B7556'}}>AI Report Chat</h2>
            <p className="text-xs mt-0.5" style={{color: '#6B7556aa'}}>Answers grounded in your uploaded reports</p>
          </div>
          <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-4">
            {messages.map((m, i) => <Message key={i} msg={m} />)}
            {loading && (
              <div className="flex justify-start mb-4">
                <div className="rounded-2xl px-4 py-3 text-sm" style={{backgroundColor: '#FBEAD6', border: '1px solid #6B755533', color: '#6B7556aa'}}>Thinking...</div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
          <form onSubmit={sendMessage} className="px-3 sm:px-5 py-3 sm:py-4 flex gap-2 sm:gap-3" style={{borderTop: '1px solid #6B755533'}}>
            <input
              type="text"
              placeholder="Ask about your reports..."
              className="flex-1 min-w-0 rounded-lg px-3 py-2 text-sm focus:outline-none"
              style={{backgroundColor: '#FBEAD6', border: '1px solid #6B755555', color: '#6B7556'}}
              value={input}
              onChange={e => setInput(e.target.value)}
            />
            <button type="submit" disabled={loading || !input.trim()} className="shrink-0 px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors" style={{backgroundColor: '#6B7556', color: '#FBEAD6'}}>
              Send
            </button>
          </form>
        </div>

        <div className="rounded-2xl p-4 sm:p-5 h-fit" style={{backgroundColor: '#E5BCA9', border: '1px solid #6B755533'}}>
          <h3 className="font-semibold mb-1" style={{color: '#6B7556'}}>Term Explainer</h3>
          <p className="text-xs mb-4" style={{color: '#6B7556aa'}}>Get plain-English explanations of medical terms</p>
          <form onSubmit={explainTerm} className="space-y-3">
            <input
              type="text"
              placeholder="e.g. Microcytic hypochromic"
              className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none"
              style={{backgroundColor: '#FBEAD6', border: '1px solid #6B755555', color: '#6B7556'}}
              value={term}
              onChange={e => setTerm(e.target.value)}
            />
            <button type="submit" disabled={explaining || !term.trim()} className="w-full py-2 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors" style={{backgroundColor: '#6B7556', color: '#FBEAD6'}}>
              {explaining ? 'Explaining...' : 'Explain'}
            </button>
          </form>
          {explanation && (
            <div className="mt-4 text-sm p-3 rounded-lg leading-relaxed break-words" style={{backgroundColor: '#FBEAD6', color: '#6B7556', border: '1px solid #6B755533'}}>
              {explanation}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
