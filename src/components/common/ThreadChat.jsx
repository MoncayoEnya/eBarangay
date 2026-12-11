import React, { useEffect, useRef, useState } from 'react';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, getDocs } from 'firebase/firestore';
import { Send, MessageSquare, Clock } from 'lucide-react';
import { db } from '../../services/firebase';
import { useAuth } from '../../hooks/useAuth';

const ms = (t) => (t?.toDate ? t.toDate().getTime() : t ? new Date(t).getTime() : Date.now());
const fmt = (t) => (t?.toDate ? t.toDate() : t ? new Date(t) : new Date()).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

// Two-way chat between an official and the resident who made a request / report.
// Messages are stored in the `messages` collection and appear live in the resident's mobile app.
export function ThreadChat({ threadType, threadId, residentUid, title = 'Messages with resident' }) {
  const { currentUser } = useAuth();
  const [rows, setRows] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);
  const myName = currentUser?.profile?.name || currentUser?.name || 'Barangay Staff';

  useEffect(() => {
    if (!threadId) return;
    return onSnapshot(query(collection(db, 'messages'), where('threadId', '==', threadId)),
      (s) => setRows(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => ms(a.createdAt) - ms(b.createdAt))),
      () => setRows([]));
  }, [threadId]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }); }, [rows.length]);

  if (!residentUid) return null; // only requests that came from the resident mobile app can be messaged

  const send = async () => {
    const t = text.trim();
    if (!t) return;
    setBusy(true);
    try {
      await addDoc(collection(db, 'messages'), {
        threadType, threadId, residentUid, senderRole: 'official', senderUid: currentUser?.uid || '',
        senderName: myName, text: t, createdAt: serverTimestamp(),
      });
      setText('');
    } catch (e) { alert('Could not send: ' + e.message); }
    setBusy(false);
  };

  return (
    <div style={{ marginTop: 20, border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
      <div style={{ padding: '10px 14px', background: '#f8fafc', fontWeight: 700, fontSize: 13, display: 'flex', gap: 8, alignItems: 'center' }}>
        <MessageSquare size={15} /> {title}
      </div>
      <div style={{ maxHeight: 240, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {rows.length === 0 && <p style={{ margin: 0, color: '#94a3b8', fontSize: 13 }}>No messages yet. Write below; the resident sees it in the app.</p>}
        {rows.map((m) => {
          const mine = m.senderRole === 'official';
          return (
            <div key={m.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '80%' }}>
              <div style={{ background: mine ? '#2563eb' : '#f1f5f9', color: mine ? '#fff' : '#0f172a', padding: '8px 12px', borderRadius: 12, fontSize: 13 }}>{m.text}</div>
              <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2, textAlign: mine ? 'right' : 'left' }}>{mine ? m.senderName : 'Resident'} · {fmt(m.createdAt)}</div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      <div style={{ display: 'flex', gap: 8, padding: 10, borderTop: '1px solid #e2e8f0' }}>
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder="Write a message to the resident…" style={{ flex: 1, padding: '8px 12px', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 13 }} />
        <button className="btn btn-primary btn-sm" onClick={send} disabled={busy || !text.trim()}><Send size={14} /> Send</button>
      </div>
    </div>
  );
}

// Shows the pickup time / queue number the resident reserved for an approved document.
export function PickupInfo({ documentId }) {
  const [slot, setSlot] = useState(null);
  useEffect(() => {
    if (!documentId) return;
    getDocs(query(collection(db, 'pickup_slots'), where('documentId', '==', documentId)))
      .then((s) => setSlot(s.docs.map((d) => d.data()).find((x) => x.status !== 'Cancelled') || null)).catch(() => {});
  }, [documentId]);
  if (!slot) return null;
  return (
    <div style={{ marginTop: 16, padding: '10px 14px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 12, fontSize: 13, display: 'flex', gap: 8, alignItems: 'center' }}>
      <Clock size={15} color="#2563eb" />
      <span><strong>Pickup reserved:</strong> {slot.date} at {slot.time} · Queue #{slot.queueNumber} · {slot.status}</span>
    </div>
  );
}
