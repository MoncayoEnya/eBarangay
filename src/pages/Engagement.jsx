import React, { useEffect, useMemo, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Plus, Trash2, Lock, Unlock, BarChart2, Users } from 'lucide-react';
import { db } from '../services/firebase';
import { useAuth } from '../hooks/useAuth';

// Community engagement: create polls residents vote on in the mobile app, and see event RSVPs.
export default function Engagement() {
  const { currentUser } = useAuth();
  const [tab, setTab] = useState('polls');
  const [polls, setPolls] = useState([]);
  const [votes, setVotes] = useState([]);
  const [events, setEvents] = useState([]);
  const [rsvps, setRsvps] = useState([]);
  const [acks, setAcks] = useState([]);
  const [q, setQ] = useState('');
  const [opts, setOpts] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const subs = [
      onSnapshot(collection(db, 'polls'), (s) => setPolls(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)))),
      onSnapshot(collection(db, 'poll_votes'), (s) => setVotes(s.docs.map((d) => d.data()))),
      onSnapshot(collection(db, 'events'), (s) => setEvents(s.docs.map((d) => ({ id: d.id, ...d.data() })))),
      onSnapshot(collection(db, 'event_rsvps'), (s) => setRsvps(s.docs.map((d) => d.data()))),
      onSnapshot(collection(db, 'announcement_acks'), (s) => setAcks(s.docs.map((d) => d.data()))),
    ];
    return () => subs.forEach((u) => u());
  }, []);

  const counts = useMemo(() => {
    const m = {};
    votes.forEach((v) => { (m[v.pollId] ||= {})[v.optionIndex] = ((m[v.pollId] || {})[v.optionIndex] || 0) + 1; });
    return m;
  }, [votes]);

  const create = async () => {
    const options = opts.split('\n').map((x) => x.trim()).filter(Boolean);
    if (q.trim().length < 5 || options.length < 2) return alert('Enter a question and at least 2 options (one per line).');
    setBusy(true);
    try {
      await addDoc(collection(db, 'polls'), { question: q.trim(), options, status: 'Active', createdBy: currentUser?.uid || '', createdAt: serverTimestamp() });
      setQ(''); setOpts('');
    } catch (e) { alert('Could not create poll: ' + e.message); }
    setBusy(false);
  };
  const toggle = (p) => updateDoc(doc(db, 'polls', p.id), { status: p.status === 'Active' ? 'Closed' : 'Active' });
  const remove = (p) => window.confirm('Delete this poll?') && deleteDoc(doc(db, 'polls', p.id));

  const card = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, marginBottom: 12 };
  const tabBtn = (id, label) => (
    <button key={id} className={`btn btn-sm ${tab === id ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab(id)}>{label}</button>
  );

  return (
    <div>
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Community Engagement</h1>
          <p className="page-subtitle">Polls, event RSVPs and announcement read counts from the resident app</p>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {tabBtn('polls', 'Polls')}{tabBtn('rsvps', 'Event RSVPs')}{tabBtn('acks', 'Announcement reads')}
      </div>

      {tab === 'polls' && (
        <>
          <div style={card}>
            <h3 style={{ margin: '0 0 10px', fontSize: 15 }}><Plus size={15} /> New poll</h3>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Question, e.g. Which day should the clean-up drive be held?"
              style={{ width: '100%', padding: 10, border: '1px solid #e2e8f0', borderRadius: 8, marginBottom: 8 }} />
            <textarea value={opts} onChange={(e) => setOpts(e.target.value)} rows={4} placeholder={'One option per line\nSaturday\nSunday'}
              style={{ width: '100%', padding: 10, border: '1px solid #e2e8f0', borderRadius: 8, marginBottom: 8 }} />
            <button className="btn btn-primary btn-md" onClick={create} disabled={busy}>Publish poll</button>
          </div>
          {polls.length === 0 && <p style={{ color: '#94a3b8' }}>No polls yet.</p>}
          {polls.map((p) => {
            const c = counts[p.id] || {};
            const total = Object.values(c).reduce((a, b) => a + b, 0);
            return (
              <div key={p.id} style={card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <strong>{p.question}</strong>
                  <span style={{ fontSize: 12, fontWeight: 700, color: p.status === 'Active' ? '#16a34a' : '#64748b' }}>{p.status}</span>
                </div>
                {p.options.map((o, i) => {
                  const n = c[i] || 0; const pct = total ? Math.round((n / total) * 100) : 0;
                  return (
                    <div key={i} style={{ marginTop: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{o}</span><span>{n} · {pct}%</span></div>
                      <div style={{ height: 8, background: '#f1f5f9', borderRadius: 4 }}><div style={{ width: `${pct}%`, height: 8, background: '#2563eb', borderRadius: 4 }} /></div>
                    </div>
                  );
                })}
                <div style={{ display: 'flex', gap: 8, marginTop: 12, alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: '#64748b' }}><BarChart2 size={12} /> {total} vote{total === 1 ? '' : 's'}</span>
                  <button className="btn btn-secondary btn-sm" onClick={() => toggle(p)}>{p.status === 'Active' ? <><Lock size={13} /> Close</> : <><Unlock size={13} /> Reopen</>}</button>
                  <button className="btn btn-secondary btn-sm" onClick={() => remove(p)}><Trash2 size={13} /> Delete</button>
                </div>
              </div>
            );
          })}
        </>
      )}

      {tab === 'rsvps' && (
        events.length === 0 ? <p style={{ color: '#94a3b8' }}>No events.</p> : events.map((e) => {
          const going = rsvps.filter((r) => r.eventId === e.id);
          return (
            <div key={e.id} style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><strong>{e.title}</strong><span style={{ fontSize: 13 }}><Users size={13} /> {going.length} going</span></div>
              <div style={{ fontSize: 12, color: '#64748b' }}>{e.date} {e.time || ''} {e.location ? '· ' + e.location : ''}</div>
              {going.length > 0 && <div style={{ marginTop: 8, fontSize: 13 }}>{going.map((g) => `${g.name}${g.purok ? ' (' + g.purok + ')' : ''}`).join(', ')}</div>}
            </div>
          );
        })
      )}

      {tab === 'acks' && (
        <div style={card}>
          <p style={{ marginTop: 0, color: '#64748b', fontSize: 13 }}>How many residents tapped “Got it” on each announcement in the app.</p>
          {Object.entries(acks.reduce((m, a) => { m[a.announcementId] = (m[a.announcementId] || 0) + 1; return m; }, {})).map(([id, n]) => (
            <div key={id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f1f5f9', fontSize: 13 }}>
              <span>{acks.find((a) => a.announcementId === id)?.title || id}</span><strong>{n}</strong>
            </div>
          ))}
          {acks.length === 0 && <p style={{ color: '#94a3b8', margin: 0 }}>No acknowledgements yet.</p>}
        </div>
      )}
    </div>
  );
}
