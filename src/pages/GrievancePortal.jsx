// src/pages/GrievancePortal.jsx
// Public resident-facing portal — no auth required
import React, { useState } from 'react';
import { submitGrievance, getAllGrievances } from '../services/grievanceService';

/* ─── tiny helpers ─── */
const CATEGORIES = ['Aid Distribution', 'Eligibility', 'Program Complaint', 'Other'];

const STATUS_META = {
  Pending:      { color: '#B45309', bg: '#FEF3C7', dot: '#F59E0B' },
  'Under Review': { color: '#1D4ED8', bg: '#DBEAFE', dot: '#3B82F6' },
  Resolved:     { color: '#065F46', bg: '#D1FAE5', dot: '#10B981' },
  Dismissed:    { color: '#475569', bg: '#F1F5F9', dot: '#94A3B8' },
};

const fmt = (ts) => {
  if (!ts) return 'Just submitted';
  try {
    return ts.toDate().toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
  } catch { return '—'; }
};

/* ─── Main component ─── */
const GrievancePortal = () => {
  const [view, setView] = useState('home'); // 'home' | 'submit' | 'track' | 'success' | 'found'

  // submit form state
  const [form, setForm] = useState({
    fullName: '', purok: '', contactNumber: '',
    category: 'Aid Distribution', programName: '', description: '',
  });
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [submittedId, setSubmittedId] = useState('');

  // track state
  const [trackName, setTrackName]   = useState('');
  const [tracking, setTracking]     = useState(false);
  const [trackResults, setTrackResults] = useState([]);
  const [trackErr, setTrackErr]     = useState('');

  const handleField = (e) => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
    setFormErr('');
  };

  const handleSubmit = async () => {
    if (!form.fullName.trim())       return setFormErr('Please enter your full name.');
    if (!form.description.trim())    return setFormErr('Please describe your grievance.');
    if (form.description.length < 20) return setFormErr('Please provide more detail (at least 20 characters).');
    setSaving(true);
    const r = await submitGrievance(form, 'resident-portal');
    setSaving(false);
    if (r.success) {
      setSubmittedId(r.id);
      setView('success');
    } else {
      setFormErr(r.error || 'Submission failed. Please try again.');
    }
  };

  const handleTrack = async () => {
    if (!trackName.trim()) return setTrackErr('Please enter the name used when filing.');
    setTracking(true);
    setTrackErr('');
    const r = await getAllGrievances();
    setTracking(false);
    if (!r.success) return setTrackErr('Unable to retrieve records. Please try again.');
    const matches = r.data.filter(g =>
      g.fullName?.toLowerCase().includes(trackName.toLowerCase())
    );
    if (matches.length === 0) return setTrackErr('No grievances found for that name. Check spelling or contact the barangay office.');
    setTrackResults(matches);
    setView('found');
  };

  return (
    <div style={styles.page}>

      {/* ══ NAV ══ */}
      <nav style={styles.nav}>
        <div style={styles.navInner}>
          <div style={styles.navBrand}>
            <div style={styles.navIcon}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
            </div>
            <div>
              <div style={styles.navTitle}>e-Barangay</div>
              <div style={styles.navSub}>Grievance Portal</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button style={view === 'submit' ? styles.navBtnActive : styles.navBtn} onClick={() => { setView('submit'); setFormErr(''); }}>
              File Grievance
            </button>
            <button style={view === 'track' || view === 'found' ? styles.navBtnActive : styles.navBtn} onClick={() => setView('track')}>
              Track Status
            </button>
          </div>
        </div>
      </nav>

      {/* ══ HOME ══ */}
      {view === 'home' && (
        <main style={styles.main}>
          {/* Hero */}
          <div style={styles.hero}>
            <div style={styles.heroTag}>Barangay Welfare Services</div>
            <h1 style={styles.heroTitle}>Your Voice Matters</h1>
            <p style={styles.heroDesc}>
              File a grievance or appeal about aid distribution, eligibility decisions,
              or any welfare program concern. We respond within <strong>5 working days</strong>.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button style={styles.heroCta} onClick={() => setView('submit')}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                  <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
                </svg>
                File a Grievance
              </button>
              <button style={styles.heroCtaSecondary} onClick={() => setView('track')}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                Track My Grievance
              </button>
            </div>
          </div>

          {/* Info cards */}
          <div style={styles.infoGrid}>
            {[
              {
                icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1D4ED8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
                label: 'Aid Distribution',
                desc: 'Concerns about receiving or not receiving aid assistance.',
                color: '#1D4ED8', bg: '#EFF6FF',
              },
              {
                icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#065F46" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>,
                label: 'Eligibility Appeals',
                desc: 'Dispute a decision about your qualification for a program.',
                color: '#065F46', bg: '#ECFDF5',
              },
              {
                icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#92400E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
                label: 'Program Complaints',
                desc: 'Report issues with how a welfare program is being administered.',
                color: '#92400E', bg: '#FFFBEB',
              },
              {
                icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#5B21B6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>,
                label: 'Other Concerns',
                desc: 'Any other welfare or barangay service-related matter.',
                color: '#5B21B6', bg: '#F5F3FF',
              },
            ].map(card => (
              <div key={card.label} style={styles.infoCard}>
                <div style={{ ...styles.infoCardIcon, background: card.bg }}>{card.icon}</div>
                <div style={{ ...styles.infoCardLabel, color: card.color }}>{card.label}</div>
                <div style={styles.infoCardDesc}>{card.desc}</div>
              </div>
            ))}
          </div>

          {/* Process */}
          <div style={styles.processBox}>
            <h3 style={styles.processTitle}>How it works</h3>
            <div style={styles.processSteps}>
              {[
                { n: '1', label: 'Submit', desc: 'Fill out the grievance form with your concern.' },
                { n: '2', label: 'Review', desc: 'Barangay staff reviews your submission.' },
                { n: '3', label: 'Action', desc: 'We take action and record the resolution.' },
                { n: '4', label: 'Notified', desc: 'You can track the status using your name.' },
              ].map((step, i, arr) => (
                <React.Fragment key={step.n}>
                  <div style={styles.step}>
                    <div style={styles.stepNum}>{step.n}</div>
                    <div style={styles.stepLabel}>{step.label}</div>
                    <div style={styles.stepDesc}>{step.desc}</div>
                  </div>
                  {i < arr.length - 1 && <div style={styles.stepLine} />}
                </React.Fragment>
              ))}
            </div>
          </div>
        </main>
      )}

      {/* ══ SUBMIT FORM ══ */}
      {view === 'submit' && (
        <main style={styles.main}>
          <div style={styles.formCard}>
            <div style={styles.formHeader}>
              <button style={styles.backBtn} onClick={() => setView('home')}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
                Back
              </button>
              <h2 style={styles.formTitle}>File a Grievance</h2>
              <p style={styles.formSub}>All submissions are confidential and reviewed by barangay officials.</p>
            </div>

            <div style={styles.formBody}>
              {formErr && (
                <div style={styles.errBox}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                  {formErr}
                </div>
              )}

              <div style={styles.fieldGroup}>
                <label style={styles.label}>Full Name <span style={styles.req}>*</span></label>
                <input
                  name="fullName" value={form.fullName} onChange={handleField}
                  placeholder="e.g. Maria Santos"
                  style={styles.input}
                />
                <span style={styles.hint}>Enter your name exactly as registered in the barangay.</span>
              </div>

              <div style={styles.row2}>
                <div style={styles.fieldGroup}>
                  <label style={styles.label}>Purok / Sitio</label>
                  <input name="purok" value={form.purok} onChange={handleField} placeholder="e.g. Purok 3" style={styles.input} />
                </div>
                <div style={styles.fieldGroup}>
                  <label style={styles.label}>Contact Number</label>
                  <input name="contactNumber" value={form.contactNumber} onChange={handleField} placeholder="09xxxxxxxxx" style={styles.input} />
                </div>
              </div>

              <div style={styles.row2}>
                <div style={styles.fieldGroup}>
                  <label style={styles.label}>Category <span style={styles.req}>*</span></label>
                  <select name="category" value={form.category} onChange={handleField} style={styles.select}>
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div style={styles.fieldGroup}>
                  <label style={styles.label}>Related Program <span style={styles.optional}>(optional)</span></label>
                  <input name="programName" value={form.programName} onChange={handleField} placeholder="e.g. 4Ps, Ayuda" style={styles.input} />
                </div>
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>
                  Description <span style={styles.req}>*</span>
                  <span style={styles.charCount}>{form.description.length}/500</span>
                </label>
                <textarea
                  name="description" value={form.description} onChange={handleField}
                  maxLength={500} rows={5}
                  placeholder="Describe your complaint, concern, or appeal in detail. Include dates, names, and specific incidents if applicable..."
                  style={styles.textarea}
                />
                <span style={styles.hint}>Be as specific as possible to help us resolve your concern faster.</span>
              </div>

              <div style={styles.privacyNote}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1D4ED8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                Your submission is private and will only be seen by authorized barangay officials.
              </div>

              <button
                style={saving ? styles.submitBtnDisabled : styles.submitBtn}
                onClick={handleSubmit}
                disabled={saving}
              >
                {saving ? (
                  <>
                    <span style={styles.spinner} />
                    Submitting…
                  </>
                ) : (
                  <>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                    Submit Grievance
                  </>
                )}
              </button>
            </div>
          </div>
        </main>
      )}

      {/* ══ SUCCESS ══ */}
      {view === 'success' && (
        <main style={{ ...styles.main, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', paddingTop: 60 }}>
          <div style={styles.successCard}>
            <div style={styles.successIcon}>
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#065F46" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <h2 style={styles.successTitle}>Grievance Submitted!</h2>
            <p style={styles.successDesc}>
              Your complaint has been received and will be reviewed by barangay officials within 5 working days.
            </p>
            {submittedId && (
              <div style={styles.refBox}>
                <span style={{ fontSize: 12, color: '#64748B', display: 'block', marginBottom: 4 }}>Reference ID</span>
                <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0F172A', fontSize: 14, letterSpacing: '.05em' }}>
                  {submittedId.slice(0, 12).toUpperCase()}
                </span>
              </div>
            )}
            <p style={{ fontSize: 13, color: '#64748B', margin: '0 0 24px', lineHeight: 1.6 }}>
              You can track the status of your grievance using the name you provided.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button style={styles.successTrackBtn} onClick={() => { setTrackName(form.fullName); setView('track'); }}>
                Track My Grievance
              </button>
              <button style={styles.successHomeBtn} onClick={() => { setView('home'); setForm({ fullName: '', purok: '', contactNumber: '', category: 'Aid Distribution', programName: '', description: '' }); }}>
                Go to Home
              </button>
            </div>
          </div>
        </main>
      )}

      {/* ══ TRACK ══ */}
      {view === 'track' && (
        <main style={styles.main}>
          <div style={styles.formCard}>
            <div style={styles.formHeader}>
              <button style={styles.backBtn} onClick={() => setView('home')}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
                Back
              </button>
              <h2 style={styles.formTitle}>Track Your Grievance</h2>
              <p style={styles.formSub}>Enter the name you used when filing to check your status.</p>
            </div>
            <div style={styles.formBody}>
              {trackErr && (
                <div style={styles.errBox}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                  {trackErr}
                </div>
              )}
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Full Name Used When Filing <span style={styles.req}>*</span></label>
                <input
                  value={trackName}
                  onChange={e => { setTrackName(e.target.value); setTrackErr(''); }}
                  placeholder="e.g. Maria Santos"
                  style={styles.input}
                  onKeyDown={e => e.key === 'Enter' && handleTrack()}
                />
              </div>
              <button
                style={tracking ? styles.submitBtnDisabled : styles.submitBtn}
                onClick={handleTrack}
                disabled={tracking}
              >
                {tracking ? (
                  <><span style={styles.spinner} />Searching…</>
                ) : (
                  <>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                    Search
                  </>
                )}
              </button>
            </div>
          </div>
        </main>
      )}

      {/* ══ RESULTS ══ */}
      {view === 'found' && (
        <main style={styles.main}>
          <div style={{ maxWidth: 680, margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <button style={styles.backBtn} onClick={() => setView('track')}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
                Back
              </button>
              <h2 style={{ ...styles.formTitle, margin: 0 }}>
                {trackResults.length} grievance{trackResults.length !== 1 ? 's' : ''} found
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {trackResults.map(g => {
                const meta = STATUS_META[g.status] || STATUS_META.Pending;
                return (
                  <div key={g.id} style={styles.resultCard}>
                    <div style={styles.resultTop}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                        <div style={{ ...styles.resultDot, background: meta.dot }} />
                        <div style={{ minWidth: 0 }}>
                          <div style={styles.resultName}>{g.fullName}</div>
                          <div style={styles.resultDate}>{fmt(g.systemInfo?.createdAt)}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                        <span style={{ ...styles.pill, color: meta.color, background: meta.bg }}>{g.status}</span>
                        <span style={styles.pillGray}>{g.category}</span>
                      </div>
                    </div>

                    <p style={styles.resultDesc}>{g.description}</p>

                    <div style={styles.resultMeta}>
                      {g.purok && <span style={styles.metaItem}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>{g.purok}</span>}
                      {g.programName && <span style={styles.metaItem}>Program: {g.programName}</span>}
                      {g.contactNumber && <span style={styles.metaItem}>{g.contactNumber}</span>}
                    </div>

                    {g.resolution && (
                      <div style={styles.resolutionBox}>
                        <span style={{ fontWeight: 600, color: '#065F46', fontSize: 12 }}>Resolution: </span>
                        <span style={{ color: '#064E3B', fontSize: 13 }}>{g.resolution}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div style={styles.newGrievanceRow}>
              <span style={{ color: '#64748B', fontSize: 14 }}>Have a new concern?</span>
              <button style={styles.newGrievanceBtn} onClick={() => { setView('submit'); setFormErr(''); }}>
                File Another Grievance
              </button>
            </div>
          </div>
        </main>
      )}

      {/* ══ FOOTER ══ */}
      <footer style={styles.footer}>
        <p>e-Barangay Management System · Grievance Portal</p>
        <p style={{ marginTop: 4, fontSize: 12 }}>For urgent matters, visit the Barangay Hall during office hours.</p>
      </footer>
    </div>
  );
};

/* ─── Styles ─── */
const styles = {
  page: {
    minHeight: '100vh',
    background: 'linear-gradient(160deg, #F0F7FF 0%, #F8FAFC 50%, #F0FFF4 100%)',
    fontFamily: "'DM Sans', system-ui, sans-serif",
    display: 'flex',
    flexDirection: 'column',
  },
  nav: {
    background: 'rgba(255,255,255,0.92)',
    backdropFilter: 'blur(12px)',
    borderBottom: '1px solid #E2E8F0',
    position: 'sticky',
    top: 0,
    zIndex: 100,
  },
  navInner: {
    maxWidth: 900,
    margin: '0 auto',
    padding: '12px 24px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  navBrand: { display: 'flex', alignItems: 'center', gap: 10 },
  navIcon: {
    width: 38, height: 38, borderRadius: 10,
    background: 'linear-gradient(135deg, #1D4ED8, #3B82F6)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#fff', flexShrink: 0,
  },
  navTitle: { fontSize: 15, fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em' },
  navSub:   { fontSize: 11, color: '#64748B', marginTop: 1 },
  navBtn: {
    padding: '7px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600,
    background: 'transparent', border: '1.5px solid #E2E8F0', color: '#475569',
    cursor: 'pointer', transition: 'all .15s',
  },
  navBtnActive: {
    padding: '7px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600,
    background: '#EFF6FF', border: '1.5px solid #BFDBFE', color: '#1D4ED8',
    cursor: 'pointer',
  },
  main: { flex: 1, maxWidth: 900, margin: '0 auto', padding: '40px 24px', width: '100%' },

  /* Hero */
  hero: { textAlign: 'center', marginBottom: 52, paddingTop: 12 },
  heroTag: {
    display: 'inline-block', fontSize: 12, fontWeight: 700, letterSpacing: '.1em',
    textTransform: 'uppercase', color: '#1D4ED8', background: '#DBEAFE',
    padding: '4px 14px', borderRadius: 99, marginBottom: 16,
  },
  heroTitle: {
    fontSize: 42, fontWeight: 900, color: '#0F172A', letterSpacing: '-0.04em',
    margin: '0 0 14px', lineHeight: 1.1,
  },
  heroDesc: {
    fontSize: 17, color: '#475569', lineHeight: 1.7, maxWidth: 520,
    margin: '0 auto 28px',
  },
  heroCta: {
    display: 'inline-flex', alignItems: 'center', gap: 8,
    background: 'linear-gradient(135deg,#1D4ED8,#3B82F6)',
    color: '#fff', padding: '13px 26px', borderRadius: 12,
    fontSize: 15, fontWeight: 700, border: 'none', cursor: 'pointer',
    boxShadow: '0 4px 14px rgba(29,78,216,0.35)',
  },
  heroCtaSecondary: {
    display: 'inline-flex', alignItems: 'center', gap: 8,
    background: '#fff', color: '#1D4ED8',
    padding: '13px 26px', borderRadius: 12,
    fontSize: 15, fontWeight: 700,
    border: '2px solid #BFDBFE', cursor: 'pointer',
  },

  /* Info cards */
  infoGrid: {
    display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
    gap: 14, marginBottom: 40,
  },
  infoCard: {
    background: '#fff', borderRadius: 14, padding: '20px 18px',
    border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(15,23,42,.06)',
  },
  infoCardIcon: {
    width: 42, height: 42, borderRadius: 10, display: 'flex',
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  infoCardLabel: { fontSize: 14, fontWeight: 700, marginBottom: 6 },
  infoCardDesc: { fontSize: 13, color: '#64748B', lineHeight: 1.55 },

  /* Process */
  processBox: {
    background: '#fff', borderRadius: 16, padding: '28px 32px',
    border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(15,23,42,.06)',
  },
  processTitle: { fontSize: 17, fontWeight: 800, color: '#0F172A', marginBottom: 24, letterSpacing: '-0.02em' },
  processSteps: { display: 'flex', alignItems: 'flex-start', gap: 0, flexWrap: 'wrap' },
  step: { flex: 1, minWidth: 120, textAlign: 'center', padding: '0 8px' },
  stepNum: {
    width: 38, height: 38, borderRadius: '50%',
    background: 'linear-gradient(135deg,#1D4ED8,#3B82F6)',
    color: '#fff', fontSize: 16, fontWeight: 800,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    margin: '0 auto 10px',
  },
  stepLabel: { fontSize: 14, fontWeight: 700, color: '#0F172A', marginBottom: 5 },
  stepDesc:  { fontSize: 12, color: '#64748B', lineHeight: 1.55 },
  stepLine:  {
    flex: 'none', width: 32, height: 2,
    background: 'linear-gradient(90deg,#BFDBFE,#BFDBFE)',
    marginTop: 18, alignSelf: 'flex-start',
  },

  /* Form */
  formCard: {
    background: '#fff', borderRadius: 20, maxWidth: 680, margin: '0 auto',
    border: '1px solid #E2E8F0', boxShadow: '0 4px 20px rgba(15,23,42,.08)',
    overflow: 'hidden',
  },
  formHeader: {
    padding: '28px 32px 24px',
    borderBottom: '1px solid #F1F5F9',
    background: 'linear-gradient(160deg,#F8FAFC,#fff)',
  },
  formTitle: { fontSize: 22, fontWeight: 800, color: '#0F172A', letterSpacing: '-0.03em', margin: '8px 0 6px' },
  formSub:   { fontSize: 14, color: '#64748B', margin: 0 },
  formBody:  { padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 18 },
  backBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 5,
    background: 'transparent', border: 'none', color: '#64748B',
    fontSize: 13, fontWeight: 600, cursor: 'pointer', padding: 0,
  },
  label: {
    display: 'flex', alignItems: 'center', gap: 4,
    fontSize: 13.5, fontWeight: 600, color: '#374151', marginBottom: 6,
  },
  req:      { color: '#EF4444' },
  optional: { fontSize: 11.5, color: '#94A3B8', fontWeight: 400 },
  charCount:{ marginLeft: 'auto', fontSize: 11.5, color: '#94A3B8', fontWeight: 400 },
  input: {
    width: '100%', padding: '10px 13px', borderRadius: 9,
    border: '1.5px solid #E2E8F0', fontSize: 14, color: '#0F172A',
    outline: 'none', fontFamily: 'inherit',
    transition: 'border-color .15s',
    boxSizing: 'border-box',
  },
  select: {
    width: '100%', padding: '10px 13px', borderRadius: 9,
    border: '1.5px solid #E2E8F0', fontSize: 14, color: '#0F172A',
    outline: 'none', fontFamily: 'inherit', background: '#fff',
    cursor: 'pointer', boxSizing: 'border-box',
  },
  textarea: {
    width: '100%', padding: '10px 13px', borderRadius: 9,
    border: '1.5px solid #E2E8F0', fontSize: 14, color: '#0F172A',
    outline: 'none', fontFamily: 'inherit', resize: 'vertical',
    lineHeight: 1.65, boxSizing: 'border-box',
  },
  hint:      { fontSize: 11.5, color: '#94A3B8', display: 'block', marginTop: 5 },
  row2:      { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 },
  fieldGroup:{ display: 'flex', flexDirection: 'column' },
  errBox: {
    display: 'flex', alignItems: 'center', gap: 8,
    padding: '10px 14px', background: '#FEF2F2',
    border: '1.5px solid #FECACA', borderRadius: 9,
    fontSize: 13, color: '#DC2626', fontWeight: 500,
  },
  privacyNote: {
    display: 'flex', alignItems: 'center', gap: 8,
    fontSize: 12.5, color: '#1D4ED8', background: '#EFF6FF',
    padding: '10px 14px', borderRadius: 9, fontWeight: 500,
  },
  submitBtn: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    background: 'linear-gradient(135deg,#1D4ED8,#3B82F6)',
    color: '#fff', border: 'none', borderRadius: 10,
    padding: '13px 24px', fontSize: 15, fontWeight: 700,
    cursor: 'pointer', width: '100%',
    boxShadow: '0 4px 14px rgba(29,78,216,0.3)',
  },
  submitBtnDisabled: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    background: '#94A3B8', color: '#fff', border: 'none', borderRadius: 10,
    padding: '13px 24px', fontSize: 15, fontWeight: 700,
    cursor: 'not-allowed', width: '100%',
  },
  spinner: {
    display: 'inline-block', width: 16, height: 16,
    border: '2.5px solid rgba(255,255,255,0.3)',
    borderTopColor: '#fff', borderRadius: '50%',
    animation: 'spin .7s linear infinite',
  },

  /* Success */
  successCard: {
    background: '#fff', borderRadius: 20, maxWidth: 480, width: '100%',
    border: '1px solid #E2E8F0', boxShadow: '0 4px 24px rgba(15,23,42,.10)',
    padding: '40px 36px', textAlign: 'center',
  },
  successIcon: {
    width: 72, height: 72, borderRadius: '50%',
    background: 'linear-gradient(135deg,#D1FAE5,#A7F3D0)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    margin: '0 auto 20px',
  },
  successTitle: { fontSize: 24, fontWeight: 800, color: '#0F172A', marginBottom: 10, letterSpacing: '-0.03em' },
  successDesc:  { fontSize: 15, color: '#475569', lineHeight: 1.65, marginBottom: 20 },
  refBox: {
    background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10,
    padding: '12px 20px', marginBottom: 16,
  },
  successTrackBtn: {
    padding: '11px 22px', borderRadius: 9, fontSize: 14, fontWeight: 700,
    background: 'linear-gradient(135deg,#1D4ED8,#3B82F6)', color: '#fff',
    border: 'none', cursor: 'pointer',
  },
  successHomeBtn: {
    padding: '11px 22px', borderRadius: 9, fontSize: 14, fontWeight: 700,
    background: '#F1F5F9', color: '#475569',
    border: '1.5px solid #E2E8F0', cursor: 'pointer',
  },

  /* Results */
  resultCard: {
    background: '#fff', borderRadius: 14, padding: '20px 22px',
    border: '1px solid #E2E8F0', boxShadow: '0 1px 4px rgba(15,23,42,.06)',
  },
  resultTop:  { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, flexWrap: 'wrap' },
  resultDot:  { width: 10, height: 10, borderRadius: '50%', flexShrink: 0 },
  resultName: { fontSize: 15, fontWeight: 700, color: '#0F172A' },
  resultDate: { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  resultDesc: { fontSize: 14, color: '#374151', lineHeight: 1.65, marginBottom: 10 },
  resultMeta: { display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 10 },
  metaItem:   { display: 'flex', alignItems: 'center', gap: 4, fontSize: 12.5, color: '#64748B' },
  resolutionBox: {
    background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: 8,
    padding: '10px 14px', marginTop: 6,
  },
  pill: {
    display: 'inline-flex', alignItems: 'center',
    padding: '4px 11px', borderRadius: 99, fontSize: 12, fontWeight: 700,
  },
  pillGray: {
    display: 'inline-flex', alignItems: 'center',
    padding: '4px 11px', borderRadius: 99, fontSize: 12, fontWeight: 600,
    background: '#F1F5F9', color: '#475569',
  },
  newGrievanceRow: {
    display: 'flex', alignItems: 'center', gap: 12,
    justifyContent: 'center', marginTop: 28,
  },
  newGrievanceBtn: {
    padding: '9px 18px', borderRadius: 8, fontSize: 13, fontWeight: 700,
    background: 'linear-gradient(135deg,#1D4ED8,#3B82F6)', color: '#fff',
    border: 'none', cursor: 'pointer',
  },

  /* Footer */
  footer: {
    textAlign: 'center', padding: '24px 24px 32px',
    fontSize: 13, color: '#94A3B8', borderTop: '1px solid #F1F5F9',
    background: 'rgba(255,255,255,0.6)',
  },
};

/* Spinner keyframes via a global style tag */
if (typeof document !== 'undefined') {
  const id = 'gp-spinner-style';
  if (!document.getElementById(id)) {
    const s = document.createElement('style');
    s.id = id;
    s.textContent = '@keyframes spin { to { transform: rotate(360deg); } }';
    document.head.appendChild(s);
  }
}

export default GrievancePortal;
