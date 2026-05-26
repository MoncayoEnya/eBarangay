// src/components/chat/BarangayChat.jsx
import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Bot, User, Minus, Sparkles } from 'lucide-react';
import { db } from '../../services/firebase';
import { collection, getDocs, query, orderBy, limit, where } from 'firebase/firestore';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

/* ── Firestore context fetcher ─────────────────────────────── */
const fetchContext = async (message) => {
  const msg = message.toLowerCase();
  const ctx = {};
  try {
    if (msg.includes('clearance') || msg.includes('document') || msg.includes('certificate') || msg.includes('request') || msg.includes('papel') || msg.includes('sertipiko')) {
      const snap = await getDocs(query(collection(db, 'documents'), orderBy('systemInfo.createdAt', 'desc'), limit(20)));
      ctx.documents = snap.docs.map(d => { const data = d.data(); return { requestId: data.requestId, type: data.documentType, requester: data.requester?.name, status: data.status, controlNum: data.document?.controlNumber, purpose: data.purpose }; });
    }
    if (msg.includes('collection') || msg.includes('garbage') || msg.includes('basura') || msg.includes('schedule') || msg.includes('waste') || msg.includes('collect')) {
      const snap = await getDocs(collection(db, 'waste_schedules'));
      ctx.wasteSchedules = snap.docs.map(d => { const data = d.data(); return { type: data.type, purok: data.purok, days: data.days }; });
    }
    if (msg.includes('evacuation') || msg.includes('emergency') || msg.includes('typhoon') || msg.includes('flood') || msg.includes('shelter') || msg.includes('alert') || msg.includes('likas') || msg.includes('bagyo') || msg.includes('baha')) {
      const alertSnap  = await getDocs(query(collection(db, 'drrm_alerts'), orderBy('createdAt', 'desc'), limit(5)));
      const centerSnap = await getDocs(collection(db, 'drrm_centers'));
      ctx.alerts  = alertSnap.docs.map(d => ({ ...d.data(), id: d.id }));
      ctx.centers = centerSnap.docs.map(d => { const data = d.data(); return { name: data.name, address: data.address, capacity: data.capacity, status: data.status }; });
    }
    if (msg.includes('ayuda') || msg.includes('aid') || msg.includes('benefit') || msg.includes('senior') || msg.includes('pwd') || msg.includes('4ps') || msg.includes('eligible') || msg.includes('tulong')) {
      const snap = await getDocs(collection(db, 'welfare_programs'));
      ctx.welfarePrograms = snap.docs.map(d => { const data = d.data(); return { name: data.name, aidType: data.aidType, description: data.description, status: data.status }; });
    }
    if (msg.includes('appointment') || msg.includes('health') || msg.includes('clinic') || msg.includes('nurse') || msg.includes('doctor') || msg.includes('kalusugan') || msg.includes('checkup') || msg.includes('bakuna') || msg.includes('vaccine')) {
      const snap = await getDocs(query(collection(db, 'health_appointments'), where('status', '==', 'Scheduled'), orderBy('date', 'asc'), limit(10)));
      ctx.appointments = snap.docs.map(d => { const data = d.data(); return { patient: data.patientName, date: data.date, time: data.time, type: data.type, status: data.status }; });
    }
    if (msg.includes('announcement') || msg.includes('notice') || msg.includes('anunsyo') || msg.includes('balita') || msg.includes('news')) {
      const snap = await getDocs(query(collection(db, 'announcements'), orderBy('systemInfo.createdAt', 'desc'), limit(5)));
      ctx.announcements = snap.docs.map(d => { const data = d.data(); return { title: data.title, description: data.description, type: data.type, targetGroup: data.targetGroup }; });
    }
    if (msg.includes('event') || msg.includes('meeting') || msg.includes('assembly') || msg.includes('pulong') || msg.includes('aktibidad')) {
      const snap = await getDocs(query(collection(db, 'events'), orderBy('date', 'asc'), limit(10)));
      ctx.events = snap.docs.map(d => { const data = d.data(); return { title: data.title, date: data.date, time: data.time, location: data.location, category: data.category }; });
    }
  } catch (e) { console.warn('[Chatbot] Context fetch error:', e.message); }
  return ctx;
};

/* ── Groq API call ─────────────────────────────────────────── */
const askGroq = async (messages, context, barangayName) => {
  const contextStr = Object.keys(context).length > 0 ? '\n\nLIVE BARANGAY DATA:\n' + JSON.stringify(context, null, 2) : '';
  const system = `You are the official AI assistant of Barangay ${barangayName || 'e-Barangay'}, Cebu City, Philippines. You assist both residents and barangay staff.

LANGUAGE: Reply in the same language the user uses — Filipino, Cebuano, or English.

STYLE: Professional, clear, and concise. No emojis. Use bullet points for lists. Give direct answers first.
- Documents: state requirements, processing time, and fee.
- Waste: state exact day and time per purok.
- Emergency: give evacuation center name, address, and capacity.
- Welfare: state eligibility and required documents.
- Health: provide schedule and booking instructions.

RULES: Use only live data provided. Never invent details. Keep responses under 4 short paragraphs.
${contextStr}`;

  const resp = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${import.meta.env.VITE_GROQ_API_KEY}` },
    body: JSON.stringify({ model: 'llama-3.3-70b-versatile', max_tokens: 600, temperature: 0.4, messages: [{ role: 'system', content: system }, ...messages] }),
  });
  const data = await resp.json();
  return data.choices?.[0]?.message?.content || 'Unable to process your request at this time. Please try again.';
};

const SUGGESTIONS = [
  'Kailan ang garbage collection sa aming sitio?',
  'San na ang aking document request?',
  'Sino ang dapat kontakin sa emergency?',
  'Am I eligible for senior citizen aid?',
  'What events are coming up?',
];

/* ── Component ─────────────────────────────────────────────── */
export default function BarangayChat({ barangayName }) {
  const [open,      setOpen]     = useState(false);
  const [messages,  setMessages] = useState([]);
  const [input,     setInput]    = useState('');
  const [loading,   setLoading]  = useState(false);
  const [minimized, setMin]      = useState(false);
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([{
        role: 'assistant',
        content: `Good day. I am the AI Assistant of Barangay ${barangayName || 'e-Barangay'}.\n\nYou may ask me in Filipino, Cebuano, or English about:\n- Document requests and status\n- Waste collection schedules\n- Health appointments\n- Emergency and evacuation information\n- Social welfare programs\n- Events and announcements\n\nHow may I assist you?`,
        time: new Date(),
      }]);
    }
  }, [open]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, loading]);
  useEffect(() => { if (open && !minimized) inputRef.current?.focus(); }, [open, minimized]);

  const send = async (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput('');
    const userMsg = { role: 'user', content: msg, time: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);
    try {
      const context = await fetchContext(msg);
      const history = [...messages, userMsg].slice(-10).map(m => ({ role: m.role, content: m.content }));
      const reply   = await askGroq(history, context, barangayName);
      setMessages(prev => [...prev, { role: 'assistant', content: reply, time: new Date() }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Connection error. Please try again.', time: new Date() }]);
    }
    setLoading(false);
  };

  const fmt = (d) => d?.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' });

  return (
    <>
      {/* ── Floating trigger ── */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          title="Barangay AI Assistant"
          className="chat-fab"
        >
          <MessageSquare size={22} color="#fff" />
        </button>
      )}

      {/* ── Chat window ── */}
      {open && (
        <div className={`chat-window ${minimized ? 'chat-window--minimized' : ''}`}>

          {/* Header — matches modal-header-gradient style */}
          <div className="chat-header">
            <div className="chat-header-left">
              <div className="chat-header-icon">
                <Sparkles size={17} color="#fff" />
              </div>
              <div>
                <p className="chat-header-title">Barangay AI Assistant</p>
                <p className="chat-header-sub">Filipino · Cebuano · English</p>
              </div>
            </div>
            <div className="chat-header-actions">
              <button className="chat-ctrl-btn" onClick={() => setMin(p => !p)} title={minimized ? 'Expand' : 'Minimize'}>
                <Minus size={15} />
              </button>
              <button className="chat-ctrl-btn" onClick={() => setOpen(false)} title="Close">
                <X size={15} />
              </button>
            </div>
          </div>

          {!minimized && (
            <>
              {/* Messages area */}
              <div className="chat-messages">

                {/* Quick-start suggestions */}
                {messages.length <= 1 && (
                  <div className="chat-suggestions">
                    <p className="chat-suggestions-label">Suggested questions</p>
                    <div className="chat-suggestions-list">
                      {SUGGESTIONS.map(s => (
                        <button key={s} className="chat-suggestion-chip" onClick={() => send(s)}>
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Message bubbles */}
                {messages.map((m, i) => (
                  <div key={i} className={`chat-row chat-row--${m.role}`}>
                    <div className={`chat-avatar chat-avatar--${m.role}`}>
                      {m.role === 'user'
                        ? <User size={13} color="#fff" />
                        : <Bot size={13} color="var(--primary)" />}
                    </div>
                    <div className={`chat-bubble chat-bubble--${m.role}`}>
                      <div className="chat-bubble-text">{m.content}</div>
                      <div className="chat-bubble-time">{fmt(m.time)}</div>
                    </div>
                  </div>
                ))}

                {/* Typing indicator */}
                {loading && (
                  <div className="chat-row chat-row--assistant">
                    <div className="chat-avatar chat-avatar--assistant">
                      <Bot size={13} color="var(--primary)" />
                    </div>
                    <div className="chat-bubble chat-bubble--assistant chat-bubble--typing">
                      <span className="chat-dot" style={{ animationDelay: '0s' }} />
                      <span className="chat-dot" style={{ animationDelay: '0.2s' }} />
                      <span className="chat-dot" style={{ animationDelay: '0.4s' }} />
                    </div>
                  </div>
                )}

                <div ref={bottomRef} />
              </div>

              {/* Input bar */}
              <div className="chat-input-bar">
                <div className="chat-input-field">
                  <input
                    ref={inputRef}
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
                    placeholder="Ask a question..."
                    disabled={loading}
                    className="chat-input"
                  />
                </div>
                <button
                  onClick={() => send()}
                  disabled={!input.trim() || loading}
                  className={`chat-send-btn ${input.trim() && !loading ? 'chat-send-btn--active' : ''}`}
                >
                  <Send size={15} />
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <style>{`
        /* ── FAB ── */
        .chat-fab {
          position: fixed; bottom: 28px; right: 28px; z-index: 9998;
          width: 50px; height: 50px; border-radius: 50%;
          background: var(--primary);
          border: none; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 4px 16px rgba(27,79,219,0.35);
          transition: var(--transition);
        }
        .chat-fab:hover {
          background: var(--primary-hover);
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(27,79,219,0.45);
        }

        /* ── Window ── */
        .chat-window {
          position: fixed; bottom: 28px; right: 28px; z-index: 9999;
          width: 380px; border-radius: var(--radius-2xl);
          background: var(--surface);
          border: 1px solid var(--border);
          box-shadow: var(--shadow-modal);
          display: flex; flex-direction: column;
          height: 560px;
          transition: height 0.22s ease;
          overflow: hidden;
          font-family: var(--font);
        }
        .chat-window--minimized { height: 58px; }

        /* ── Header — same gradient as modal-header-gradient ── */
        .chat-header {
          background: linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%);
          padding: 14px 16px;
          display: flex; align-items: center; justify-content: space-between;
          flex-shrink: 0;
          position: relative; overflow: hidden;
        }
        .chat-header::before {
          content: ''; position: absolute; right: -24px; top: -24px;
          width: 90px; height: 90px; border-radius: 50%;
          background: rgba(255,255,255,0.08); pointer-events: none;
        }
        .chat-header-left { display: flex; align-items: center; gap: 11px; position: relative; }
        .chat-header-icon {
          width: 36px; height: 36px; border-radius: var(--radius-md);
          background: rgba(255,255,255,0.18);
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .chat-header-title { margin: 0; font-size: 13.5px; font-weight: 700; color: #fff; letter-spacing: -0.015em; }
        .chat-header-sub   { margin: 2px 0 0; font-size: 11px; color: rgba(255,255,255,0.65); }
        .chat-header-actions { display: flex; align-items: center; gap: 4px; position: relative; }
        .chat-ctrl-btn {
          width: 28px; height: 28px; border-radius: var(--radius-sm);
          background: rgba(255,255,255,0.12); border: none; cursor: pointer;
          color: rgba(255,255,255,0.85);
          display: flex; align-items: center; justify-content: center;
          transition: var(--transition);
        }
        .chat-ctrl-btn:hover { background: rgba(255,255,255,0.25); }

        /* ── Messages ── */
        .chat-messages {
          flex: 1; overflow-y: auto;
          padding: 16px 14px 8px;
          display: flex; flex-direction: column; gap: 10px;
          background: var(--neutral);
        }
        .chat-messages::-webkit-scrollbar { width: 4px; }
        .chat-messages::-webkit-scrollbar-thumb { background: var(--border); border-radius: 4px; }

        /* ── Suggestions ── */
        .chat-suggestions { margin-bottom: 6px; }
        .chat-suggestions-label {
          font-size: 10.5px; font-weight: 700; color: var(--text-muted);
          text-transform: uppercase; letter-spacing: 0.07em; margin-bottom: 8px;
        }
        .chat-suggestions-list { display: flex; flex-direction: column; gap: 5px; }
        .chat-suggestion-chip {
          width: 100%; text-align: left;
          padding: 8px 12px; border-radius: var(--radius-md);
          border: 1.5px solid var(--border);
          background: var(--surface); color: var(--text-secondary);
          font-family: var(--font); font-size: 12px; font-weight: 500;
          cursor: pointer; transition: var(--transition);
          line-height: 1.4;
        }
        .chat-suggestion-chip:hover {
          border-color: var(--primary); color: var(--primary);
          background: var(--primary-light);
        }

        /* ── Rows & Bubbles ── */
        .chat-row {
          display: flex; gap: 8px; align-items: flex-end;
        }
        .chat-row--user { flex-direction: row-reverse; }

        .chat-avatar {
          width: 28px; height: 28px; border-radius: var(--radius-md);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .chat-avatar--user      { background: var(--primary); }
        .chat-avatar--assistant { background: var(--primary-light); border: 1px solid var(--primary-mid); }

        .chat-bubble {
          max-width: 78%;
          border-radius: var(--radius-lg);
          padding: 10px 13px;
          font-size: 13px; line-height: 1.6;
          white-space: pre-wrap; word-break: break-word;
        }
        .chat-bubble--user {
          background: var(--primary); color: #fff;
          border-radius: var(--radius-lg) var(--radius-lg) var(--radius-sm) var(--radius-lg);
          box-shadow: var(--shadow-sm);
        }
        .chat-bubble--assistant {
          background: var(--surface); color: var(--text);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg) var(--radius-lg) var(--radius-lg) var(--radius-sm);
          box-shadow: var(--shadow-xs);
        }
        .chat-bubble--typing {
          display: flex; align-items: center; gap: 5px;
          padding: 12px 16px;
        }
        .chat-bubble-text { }
        .chat-bubble-time {
          font-size: 10px; margin-top: 5px; text-align: right;
          opacity: 0.5;
        }

        /* ── Typing dots ── */
        .chat-dot {
          display: inline-block; width: 6px; height: 6px;
          border-radius: 50%; background: var(--text-muted);
          animation: chatDot 1.2s ease-in-out infinite;
        }

        /* ── Input bar ── */
        .chat-input-bar {
          padding: 12px 14px;
          border-top: 1px solid var(--border);
          display: flex; align-items: center; gap: 8px;
          flex-shrink: 0; background: var(--surface);
        }
        .chat-input-field {
          flex: 1;
          display: flex; align-items: center;
          background: var(--neutral);
          border: 1.5px solid var(--border);
          border-radius: var(--radius-md);
          padding: 0 12px;
          transition: var(--transition);
        }
        .chat-input-field:focus-within {
          border-color: var(--primary);
          box-shadow: 0 0 0 3px rgba(27,79,219,0.10);
          background: var(--surface);
        }
        .chat-input {
          flex: 1; border: none; outline: none;
          background: transparent;
          font-family: var(--font); font-size: 13px; color: var(--text);
          padding: 9px 0;
        }
        .chat-input::placeholder { color: var(--text-muted); }
        .chat-input:disabled { opacity: 0.6; }

        .chat-send-btn {
          width: 36px; height: 36px; border-radius: var(--radius-md);
          border: 1.5px solid var(--border);
          background: var(--surface); color: var(--text-muted);
          display: flex; align-items: center; justify-content: center;
          cursor: not-allowed; flex-shrink: 0;
          transition: var(--transition);
        }
        .chat-send-btn--active {
          background: var(--primary); border-color: var(--primary);
          color: #fff; cursor: pointer;
          box-shadow: 0 2px 8px rgba(27,79,219,0.30);
        }
        .chat-send-btn--active:hover {
          background: var(--primary-hover); border-color: var(--primary-hover);
          transform: translateY(-1px);
        }

        @keyframes chatDot { 0%,80%,100%{transform:scale(0.6);opacity:0.4} 40%{transform:scale(1);opacity:1} }
      `}</style>
    </>
  );
}