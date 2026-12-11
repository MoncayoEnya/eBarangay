// src/components/health/OutbreakWarning.jsx
// Disease Outbreak Early Warning System
// CS Concepts: CUSUM (Cumulative Sum) statistical process control,
// EWMA (Exponentially Weighted Moving Average), Geo-clustering, Anomaly detection

import React, { useState, useMemo } from 'react';
import {
  AlertTriangle, Activity, MapPin, Bell,
  CheckCircle, Loader, Brain, ChevronDown,
  ChevronUp, BarChart2, TrendingUp, X,
} from 'lucide-react';

const DISEASE_LIST = [
  'Dengue', 'Influenza', 'Diarrhea', 'COVID-19',
  'Typhoid', 'Tuberculosis', 'Measles', 'Chickenpox',
];

// ── Algorithms ───────────────────────────────────────────────

/** CUSUM — detects upward shift from baseline mean */
const runCUSUM = (weeklyCounts, k = 0.5, h = 4) => {
  if (weeklyCounts.length < 2) return { alarm: false, cusumValues: [], level: 'NORMAL' };

  const prev = weeklyCounts.slice(0, -1);
  const mean = prev.reduce((a, b) => a + b, 0) / Math.max(prev.length, 1);
  const std  = Math.sqrt(
    prev.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(prev.length, 1)
  ) || 1;

  const kAdj = k * std;
  let cusum  = 0;
  const cusumValues = [];

  for (const x of weeklyCounts) {
    cusum = Math.max(0, cusum + (x - mean - kAdj));
    cusumValues.push(parseFloat(cusum.toFixed(2)));
  }

  const latest    = cusumValues[cusumValues.length - 1];
  const threshold = h * std;

  let level = 'NORMAL';
  if      (latest > threshold * 2)   level = 'CRITICAL';
  else if (latest > threshold * 1.5) level = 'WARNING';
  else if (latest > threshold)       level = 'WATCH';

  return {
    alarm: latest > threshold, cusumValues, level,
    latest: parseFloat(latest.toFixed(2)),
    threshold: parseFloat(threshold.toFixed(2)),
    mean: parseFloat(mean.toFixed(1)),
  };
};

/** EWMA — smoothed trend */
const runEWMA = (values, lambda = 0.2) => {
  if (!values.length) return [];
  const ewma = [values[0]];
  for (let i = 1; i < values.length; i++) {
    ewma.push(parseFloat((lambda * values[i] + (1 - lambda) * ewma[i - 1]).toFixed(2)));
  }
  return ewma;
};

/** Geo-clustering — counts per purok */
const clusterByPurok = (cases) => {
  const counts = {};
  cases.forEach(c => {
    const p = c.purok || 'Unknown';
    counts[p] = (counts[p] || 0) + 1;
  });
  return Object.entries(counts)
    .map(([purok, count]) => ({ purok, count }))
    .sort((a, b) => b.count - a.count);
};

/** Build weekly case counts from raw case records */
const buildWeeklyData = (cases, disease, weeksBack = 8) => {
  const now   = new Date();
  const weeks = Array.from({ length: weeksBack }, (_, i) => {
    const end = new Date(now);
    end.setDate(end.getDate() - i * 7);
    const start = new Date(end);
    start.setDate(start.getDate() - 7);
    return { start, end, count: 0, label: `W-${weeksBack - i}` };
  }).reverse();

  cases
    .filter(c => !disease || c.disease === disease)
    .forEach(c => {
      const ts = c.dateOnset || c.createdAt;
      if (!ts) return;
      const d = ts.toDate
        ? ts.toDate()
        : new Date(ts.seconds ? ts.seconds * 1000 : ts);
      for (const week of weeks) {
        if (d >= week.start && d < week.end) { week.count++; break; }
      }
    });

  return weeks;
};

// ── Alert level config ───────────────────────────────────────
const LEVEL_CONFIG = {
  CRITICAL: { badgeClass: 'badge-danger',   label: 'Critical', Icon: AlertTriangle },
  WARNING:  { badgeClass: 'badge-warning',  label: 'Warning',  Icon: AlertTriangle },
  WATCH:    { badgeClass: 'badge-info',     label: 'Watch',    Icon: Activity      },
  NORMAL:   { badgeClass: 'badge-success',  label: 'Normal',   Icon: CheckCircle   },
};

// ── Mini bar chart ───────────────────────────────────────────
const MiniSparkline = ({ counts, alertLevel }) => {
  const max = Math.max(...counts, 1);
  const barColor = alertLevel === 'NORMAL' ? 'var(--border)' : 'var(--primary)';

  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 24 }}>
      {counts.map((c, i) => (
        <div
          key={i}
          style={{
            width: 5, borderRadius: 2,
            background: i === counts.length - 1 ? barColor : 'var(--border)',
            height: `${Math.max(3, (c / max) * 24)}px`,
            transition: 'height 0.3s',
          }}
        />
      ))}
    </div>
  );
};

// ── Disease Detail Modal ─────────────────────────────────────
const DiseaseDetailModal = ({ result, onClose }) => {
  if (!result) return null;

  const cfg      = LEVEL_CONFIG[result.cusum.level] || LEVEL_CONFIG.NORMAL;
  const maxCount = Math.max(...result.counts, 1);
  const maxCusum = Math.max(...result.cusum.cusumValues, result.cusum.threshold, 0.1);

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      style={{ zIndex: 200 }}
    >
      <div
        className="modal-shell"
        style={{ maxWidth: 600 }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header-gradient">
          <div className="modal-header-inner">
            <div className="modal-header-left">
              <div className="modal-header-icon">
                <Activity size={20} color="#fff" />
              </div>
              <div>
                <h2 className="modal-header-title">{result.disease} — Surveillance Detail</h2>
                <p className="modal-header-sub">
                  CUSUM analysis &bull; {result.activeCases} active cases
                </p>
              </div>
            </div>
            <button className="modal-close-btn" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          {/* Alert level notice */}
          <div className={`notice notice-${
            result.cusum.level === 'CRITICAL' ? 'danger'  :
            result.cusum.level === 'WARNING'  ? 'warning' :
            result.cusum.level === 'WATCH'    ? 'info'    : 'success'
          }`}>
            <cfg.Icon size={15} />
            <div>
              <strong>{cfg.label} Alert</strong>
              <span style={{ marginLeft: 8, fontWeight: 400 }}>
                CUSUM: {result.cusum.latest} &bull; Threshold: {result.cusum.threshold} &bull; Baseline: {result.cusum.mean} cases/week
              </span>
            </div>
          </div>

          {/* Charts */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {/* Weekly Bar Chart */}
            <div className="info-section">
              <div className="info-section-header">
                <BarChart2 size={13} /> Weekly Case Count (8 weeks)
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 80 }}>
                {result.counts.map((c, i) => (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                    <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>{c}</span>
                    <div style={{
                      width: '100%', borderRadius: 3,
                      background: i === result.counts.length - 1 ? 'var(--primary)' : 'var(--primary-light)',
                      height: `${Math.max(4, (c / maxCount) * 60)}px`,
                      transition: 'height 0.4s',
                    }} />
                    <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>
                      {result.weeklyLabels[i]}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* CUSUM Chart */}
            <div className="info-section">
              <div className="info-section-header">
                <TrendingUp size={13} /> CUSUM Statistic
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 80, position: 'relative' }}>
                {/* Threshold line */}
                <div style={{
                  position: 'absolute', left: 0, right: 0,
                  bottom: `${(result.cusum.threshold / maxCusum) * 60}px`,
                  height: 1, borderTop: '1.5px dashed var(--danger)',
                  zIndex: 1,
                }} />
                {result.cusum.cusumValues.map((v, i) => {
                  const pct         = (v / maxCusum) * 60;
                  const overThresh  = v > result.cusum.threshold;
                  return (
                    <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                      <span style={{ fontSize: 9, color: overThresh ? 'var(--danger)' : 'var(--text-muted)' }}>
                        {v.toFixed(1)}
                      </span>
                      <div style={{
                        width: '100%', borderRadius: 3,
                        background: overThresh ? 'var(--danger)' : 'var(--text-muted)',
                        height: `${Math.max(2, pct)}px`,
                      }} />
                    </div>
                  );
                })}
              </div>
              <p style={{ fontSize: 10, color: 'var(--danger)', marginTop: 6 }}>
                Threshold: {result.cusum.threshold}
              </p>
            </div>
          </div>

          {/* Purok Hotspots */}
          {result.clusters.length > 0 && (
            <div className="info-section">
              <div className="info-section-header">
                <MapPin size={13} /> Purok / Sitio Hotspots (Geo-clustering)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {result.clusters.map((c, i) => (
                  <span
                    key={c.purok}
                    className={i === 0 ? 'badge badge-danger' : 'badge badge-neutral'}
                  >
                    {c.purok} ({c.count})
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {[
              ['Active Cases',   result.activeCases,       'icon-bg-danger'],
              ['Total Cases',    result.totalCases,         'icon-bg-warning'],
              ['Baseline Mean',  `${result.cusum.mean}/wk`, 'icon-bg-primary'],
            ].map(([label, value, iconBg]) => (
              <div key={label} className="stat-card" style={{ padding: '12px 14px' }}>
                <div className="stat-card-label">{label}</div>
                <div className="stat-card-value" style={{ fontSize: 20 }}>{value}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary btn-md" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
};

// ── Main Component ───────────────────────────────────────────
export default function OutbreakWarning({ diseases = [], barangayName = '' }) {
  const [aiAdvisory,   setAiAdvisory]   = useState('');
  const [loadingAI,    setLoadingAI]    = useState(false);
  const [selectedDisease, setSelectedDisease] = useState(null);

  const analysisResults = useMemo(() => {
    return DISEASE_LIST.map(disease => {
      const diseaseCases = diseases.filter(c => c.disease === disease);
      const weekly       = buildWeeklyData(diseaseCases, disease, 8);
      const counts       = weekly.map(w => w.count);
      const cusum        = runCUSUM(counts);
      const ewma         = runEWMA(counts);
      const clusters     = clusterByPurok(diseaseCases);
      const activeCases  = diseaseCases.filter(c => c.status === 'Active').length;

      return {
        disease, counts,
        weeklyLabels: weekly.map(w => w.label),
        cusum, ewma, clusters, activeCases,
        totalCases: diseaseCases.length,
      };
    }).filter(r => r.totalCases > 0 || r.cusum.level !== 'NORMAL');
  }, [diseases]);

  const criticalCount = analysisResults.filter(r => r.cusum.level === 'CRITICAL').length;
  const warningCount  = analysisResults.filter(r => r.cusum.level === 'WARNING').length;
  const watchCount    = analysisResults.filter(r => r.cusum.level === 'WATCH').length;

  const generateAdvisory = async () => {
    setLoadingAI(true);
    setAiAdvisory('');
    try {
      const alerts = analysisResults.filter(r => r.cusum.level !== 'NORMAL');
      if (!alerts.length) {
        setAiAdvisory('No current disease alerts detected. All disease counts are within normal baseline levels.');
        setLoadingAI(false);
        return;
      }

      const summary = alerts.map(r =>
        `${r.disease}: ${r.activeCases} active cases, CUSUM=${r.cusum.latest} (threshold=${r.cusum.threshold}), level=${r.cusum.level}, hotspot puroks: ${r.clusters.slice(0, 2).map(c => c.purok).join(', ')}`
      ).join('\n');

      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          max_tokens: 500,
          messages: [
            {
              role: 'system',
              content:
                'You are a public health advisor for a Philippine barangay. Write a brief, clear health advisory for the barangay captain in professional Filipino-English style. Max 3 short paragraphs. No emojis.',
            },
            {
              role: 'user',
              content: `Barangay ${barangayName}. Disease surveillance CUSUM analysis:\n${summary}\n\nWrite a brief health advisory with preventive action recommendations.`,
            },
          ],
        }),
      });
      const data = await resp.json();
      setAiAdvisory(data.choices?.[0]?.message?.content || 'Unable to generate advisory.');
    } catch {
      setAiAdvisory('Unable to generate AI advisory at this time. Please review the disease data manually.');
    }
    setLoadingAI(false);
  };

  if (!diseases.length) {
    return (
      <div className="notice notice-success">
        <CheckCircle size={16} />
        <div>
          <strong style={{ display: 'block', marginBottom: 2 }}>No disease cases recorded</strong>
          <span style={{ fontWeight: 400 }}>
            Start logging cases in the Disease Surveillance tab to enable outbreak detection.
          </span>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Summary stats */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        {[
          ['Diseases Tracked', analysisResults.length, 'icon-bg-primary'],
          ['Critical Alerts',  criticalCount,           'icon-bg-danger'],
          ['Warnings',         warningCount,            'icon-bg-warning'],
          ['Under Watch',      watchCount,              'icon-bg-accent'],
        ].map(([label, value, iconBg]) => (
          <div key={label} className="stat-card">
            <div className="stat-card-content">
              <div className="stat-card-info">
                <p className="stat-card-label">{label}</p>
                <h3 className="stat-card-value">{value}</h3>
              </div>
              <div className={`stat-icon-wrapper ${iconBg}`}>
                <Activity size={20} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Algorithm info */}
      <div className="notice notice-info">
        <Activity size={14} style={{ flexShrink: 0 }} />
        <span>
          <strong>CUSUM Algorithm</strong> — Cumulative Sum control chart detects when weekly
          case counts exceed the historical baseline by a statistically significant amount.
          EWMA smooths noise to show true trends. Click any disease card to view full charts.
        </span>
      </div>

      {/* Disease alert cards */}
      {analysisResults.length === 0 ? (
        <div className="notice notice-success">
          <CheckCircle size={15} />
          <span>All disease counts are within normal baseline levels.</span>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {analysisResults.map(r => {
            const cfg = LEVEL_CONFIG[r.cusum.level] || LEVEL_CONFIG.NORMAL;
            return (
              <div
                key={r.disease}
                className="card"
                style={{
                  padding: '14px 18px',
                  borderLeft: `4px solid ${
                    r.cusum.level === 'CRITICAL' ? 'var(--danger)'  :
                    r.cusum.level === 'WARNING'  ? 'var(--warning)' :
                    r.cusum.level === 'WATCH'    ? 'var(--accent)'  :
                    'var(--success)'
                  }`,
                  cursor: 'pointer',
                  transition: 'var(--transition)',
                }}
                onClick={() => setSelectedDisease(r)}
                role="button"
                tabIndex={0}
                onKeyDown={e => e.key === 'Enter' && setSelectedDisease(r)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: 'var(--radius-md)',
                      background: 'var(--neutral)', display: 'flex',
                      alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>
                      <cfg.Icon size={17} color={
                        r.cusum.level === 'CRITICAL' ? 'var(--danger)'  :
                        r.cusum.level === 'WARNING'  ? 'var(--warning)' :
                        r.cusum.level === 'WATCH'    ? 'var(--accent)'  :
                        'var(--success)'
                      } />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                        <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>
                          {r.disease}
                        </span>
                        <span className={`badge ${cfg.badgeClass}`}>{cfg.label}</span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {r.activeCases} active &bull; {r.totalCases} total &bull; CUSUM: {r.cusum.latest} (threshold: {r.cusum.threshold})
                      </div>
                    </div>
                  </div>
                  <MiniSparkline counts={r.counts} alertLevel={r.cusum.level} />
                  <div style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
                    <ChevronDown size={16} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* AI Advisory Generator */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <Brain size={16} color="var(--primary)" />
            AI Health Advisory Generator
          </div>
          <button
            className="btn btn-primary btn-sm"
            onClick={generateAdvisory}
            disabled={loadingAI}
          >
            {loadingAI
              ? <><Loader size={13} className="spin" /> Generating...</>
              : <><Bell size={13} /> Generate Advisory</>
            }
          </button>
        </div>

        {aiAdvisory ? (
          <div style={{
            background: 'var(--primary-light)',
            border: '1px solid var(--primary-mid)',
            borderRadius: 'var(--radius-lg)',
            padding: '14px 16px',
            fontSize: 13.5,
            color: 'var(--text)',
            lineHeight: 1.75,
            whiteSpace: 'pre-wrap',
          }}>
            {aiAdvisory}
          </div>
        ) : (
          <p style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: 0 }}>
            Click Generate Advisory to create an AI-drafted health bulletin for the Barangay Captain
            to review and distribute to residents.
          </p>
        )}
      </div>

      {/* Disease Detail Modal */}
      {selectedDisease && (
        <DiseaseDetailModal
          result={selectedDisease}
          onClose={() => setSelectedDisease(null)}
        />
      )}
    </div>
  );
}
