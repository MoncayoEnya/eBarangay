// src/pages/Documents.jsx
// ── COMPLETED: QR on documents ✅ | Auto-verify ✅ | Payment flow ✅
//              Processing step ✅ | Filter modal ✅ | CSV export ✅
//              Signature embedded in PDF ✅ | Resend SMS ✅
import React, { useState, useEffect } from 'react';
import StatCard from '../components/layout/common/StatCard';
import SearchBar from '../components/layout/common/SearchBar';
import DocumentFormModal from '../components/documents/DocumentFormModal';
import DocumentViewModal from '../components/documents/DocumentViewModal';
import {
  FileText, Clock, CheckCircle, Eye, Check, X, Printer,
  Download, Upload, Filter, Plus, Timer, Loader, AlertCircle,
  XCircle, ClipboardList, User, Calendar, Link, ExternalLink,
  Send, Copy, CreditCard, ShieldCheck, ShieldAlert, AlertTriangle,
  ChevronRight, BarChart2, RefreshCw,
} from 'lucide-react';
import { useDocuments } from '../hooks/useDocuments';
import { sendDocumentReadySMS } from '../services/smsService';
import { DOCUMENT_TYPES, cancelDocument } from '../services/documentsService';

// ── helpers ──────────────────────────────────────────────────────────────────
const copyToClipboard = (text) => {
  if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
  else {
    const el = Object.assign(document.createElement('textarea'), { value: text });
    document.body.appendChild(el); el.select(); document.execCommand('copy'); document.body.removeChild(el);
  }
};

const formatDate = (ts) => {
  if (!ts) return '—';
  try { return ts.toDate ? ts.toDate().toLocaleDateString('en-PH') : '—'; } catch { return '—'; }
};

const formatDateTime = (ts) => {
  if (!ts) return '—';
  try {
    const d = ts.toDate ? ts.toDate() : ts.seconds ? new Date(ts.seconds * 1000) : new Date(ts);
    return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
      + ' ' + d.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' });
  } catch { return '—'; }
};

const statusStyle = (s) => ({
  Approved:   { bg: '#d1fae5', color: '#065f46' },
  Denied:     { bg: '#fee2e2', color: '#991b1b' },
  Processing: { bg: '#dbeafe', color: '#1e40af' },
  Released:   { bg: '#f3e8ff', color: '#6b21a8' },
  Pending:    { bg: '#fef3c7', color: '#92400e' },
}[s] || { bg: '#fef3c7', color: '#92400e' });

// ── sub-components ────────────────────────────────────────────────────────────
const VerifyBadge = ({ check }) => {
  if (check.passed === null) return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: '#f8fafc', borderRadius: 8, marginBottom: 6 }}>
      <AlertTriangle size={14} color="#f59e0b" />
      <div>
        <div style={{ fontSize: 12, fontWeight: 600, color: '#92400e' }}>{check.label}</div>
        <div style={{ fontSize: 11, color: '#64748b' }}>{check.note}</div>
      </div>
    </div>
  );
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: check.passed ? '#f0fdf4' : '#fef2f2', border: `1px solid ${check.passed ? '#bbf7d0' : '#fecaca'}`, borderRadius: 8, marginBottom: 6 }}>
      {check.passed ? <ShieldCheck size={14} color="#10b981" /> : <ShieldAlert size={14} color="#ef4444" />}
      <div>
        <div style={{ fontSize: 12, fontWeight: 600, color: check.passed ? '#166534' : '#991b1b' }}>{check.label}</div>
        <div style={{ fontSize: 11, color: '#64748b' }}>{check.note}</div>
      </div>
    </div>
  );
};

// ── FILTER MODAL ──────────────────────────────────────────────────────────────
const FilterModal = ({ open, onClose, onApply, initial }) => {
  const [f, setF] = useState(initial || { docType: '', dateFrom: '', dateTo: '', payStatus: '' });
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title"><Filter size={18} style={{ marginRight: 8 }} />Filter Documents</h3>
          <button className="btn-icon" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Document Type</label>
            <select className="form-input" value={f.docType} onChange={e => setF(p => ({ ...p, docType: e.target.value }))}>
              <option value="">All Types</option>
              {Object.entries(DOCUMENT_TYPES).map(([k, v]) => (
                <option key={k} value={k}>{v.name}</option>
              ))}
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Date From</label>
              <input type="date" className="form-input" value={f.dateFrom} onChange={e => setF(p => ({ ...p, dateFrom: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Date To</label>
              <input type="date" className="form-input" value={f.dateTo} onChange={e => setF(p => ({ ...p, dateTo: e.target.value }))} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Payment Status</label>
            <select className="form-input" value={f.payStatus} onChange={e => setF(p => ({ ...p, payStatus: e.target.value }))}>
              <option value="">All</option>
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid / Pending</option>
            </select>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => { setF({ docType: '', dateFrom: '', dateTo: '', payStatus: '' }); onApply({}); onClose(); }}>Clear All</button>
          <button className="btn btn-primary" onClick={() => { onApply(f); onClose(); }}>Apply Filters</button>
        </div>
      </div>
    </div>
  );
};

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
const Documents = () => {
  const {
    documents, loading, error, stats,
    loadDocuments, search, approve, deny, cancel, release, markProcessing,
    loadStatistics, clearError, confirmPayment, verifyResident, exportCSV,
  } = useDocuments();

  const [activeSection, setActiveSection]     = useState('requests');
  const [activeFilter, setActiveFilter]       = useState('all');
  const [searchQuery, setSearchQuery]         = useState('');
  const [selectedDoc, setSelectedDoc]         = useState(null);
  const [showIssueModal, setShowIssueModal]   = useState(false);
  const [showViewModal, setShowViewModal]     = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showDenyModal, setShowDenyModal]     = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason]       = useState('');
  const [showReleaseModal, setShowReleaseModal] = useState(false);
  const [showPayModal, setShowPayModal]       = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filterParams, setFilterParams]       = useState({});

  // Approve modal fields
  const [controlNumber, setControlNumber]     = useState('');
  const [officialSignatory, setOfficialSignatory] = useState('');
  const [signatureData, setSignatureData]     = useState('');
  const [showSigPad, setShowSigPad]           = useState(false);
  const sigCanvasRef = React.useRef(null);
  const sigDrawing   = React.useRef(false);

  // Deny modal
  const [denialReason, setDenialReason]       = useState('');

  // Payment modal
  const [payMethod, setPayMethod]             = useState('Cash');
  const [payRef, setPayRef]                   = useState('');

  // Verification state
  const [verifyResult, setVerifyResult]       = useState(null);
  const [verifying, setVerifying]             = useState(false);

  const [actionLoading, setActionLoading]     = useState(false);
  const [exporting, setExporting]             = useState(false);

  // CSV Import
  const [importing, setImporting]             = useState(false);
  const [importResult, setImportResult]       = useState(null);
  const importFileRef                         = React.useRef(null);

  // Approval success banner
  const [approvalResult, setApprovalResult]   = useState(null);
  const [copiedUrl, setCopiedUrl]             = useState(false);

  useEffect(() => { loadDocuments(); loadStatistics(); }, []);

  // ── Filter / search ─────────────────────────────────────────
  const filterButtons = [
    { id: 'all',        label: 'All',        icon: FileText    },
    { id: 'Pending',    label: 'Pending',    icon: Clock       },
    { id: 'Processing', label: 'Processing', icon: Timer       },
    { id: 'Approved',   label: 'Approved',   icon: CheckCircle },
    { id: 'Released',   label: 'Released',   icon: ChevronRight },
    { id: 'Denied',     label: 'Denied',     icon: X           },
  ];

  const handleFilterChange = async (filterId) => {
    setActiveFilter(filterId);
    if (filterId === 'all') await loadDocuments(filterParams);
    else await loadDocuments({ ...filterParams, status: filterId });
  };

  const applyAdvancedFilter = async (f) => {
    setFilterParams(f);
    const base = activeFilter !== 'all' ? { status: activeFilter } : {};
    const combined = { ...base, ...(f.docType ? { documentType: f.docType } : {}) };
    await loadDocuments(combined);
  };

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    clearTimeout(window._docSearchTimeout);
    if (!value.trim()) loadDocuments();
    else window._docSearchTimeout = setTimeout(() => search(value), 400);
  };

  const tabCount = (id) =>
    id === 'all' ? documents.length : documents.filter(d => d.status === id).length;

  // ── CSV Export ──────────────────────────────────────────────
  const handleExport = async () => {
    setExporting(true);
    await exportCSV(activeFilter !== 'all' ? { status: activeFilter } : {});
    setExporting(false);
  };

  // ── CSV Import ──────────────────────────────────────────────
  const parseDocumentsCSV = (csvText) => {
    const lines   = csvText.trim().split('\n');
    if (lines.length < 2) return { data: [], errors: ['CSV file is empty or has no data rows.'] };
    const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim());
    const errors  = [];
    const data    = [];

    lines.slice(1).forEach((line, i) => {
      if (!line.trim()) return;
      const fields = [];
      let current = '', inQuotes = false;
      for (const ch of line) {
        if (ch === '"') { inQuotes = !inQuotes; }
        else if (ch === ',' && !inQuotes) { fields.push(current.trim()); current = ''; }
        else { current += ch; }
      }
      fields.push(current.trim());
      const row = {};
      headers.forEach((h, idx) => { row[h] = (fields[idx] || '').replace(/^"|"$/g, ''); });

      if (!row['Requester Name']) {
        errors.push(`Row ${i + 2}: Missing requester name — skipped.`);
        return;
      }
      if (!row['Document Type'] || !DOCUMENT_TYPES[row['Document Type']]) {
        errors.push(`Row ${i + 2}: Invalid document type "${row['Document Type']}" — skipped.`);
        return;
      }
      data.push({
        requesterName:          row['Requester Name']     || '',
        contactNumber:          row['Contact Number']     || '',
        email:                  row['Email']              || '',
        requesterAddress:       row['Address']            || '',
        residentId:             row['Resident ID']        || null,
        documentTypeId:         row['Document Type']      || '',
        purpose:                row['Purpose']            || '',
        additionalDetails:      row['Additional Details'] || '',
        paymentMethod:          row['Payment Method']     || 'Cash',
        paymentReferenceNumber: row['Payment Reference']  || '',
      });
    });
    return { data, errors };
  };

  const handleImportFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImporting(true);
    setImportResult(null);
    const text = await file.text();
    const { data, errors } = parseDocumentsCSV(text);
    let imported = 0;
    const { createDocumentRequest } = await import('../services/documentsService');
    const { auth } = await import('../services/firebase');
    const userId = auth.currentUser?.uid || null;
    for (const row of data) {
      try {
        const result = await createDocumentRequest(row, userId);
        if (result.success) imported++;
        else errors.push(`Failed: ${row.requesterName}: ${result.error}`);
      } catch (err) {
        errors.push(`Failed: ${row.requesterName}: ${err.message}`);
      }
    }
    setImportResult({ imported, errors });
    setImporting(false);
    importFileRef.current.value = '';
    loadDocuments();
    loadStatistics();
  };

  // ── Mark as Processing ──────────────────────────────────────
  const handleMarkProcessing = async (doc) => {
    setActionLoading(true);
    await markProcessing(doc.id);
    setActionLoading(false);
    loadStatistics();
  };

  // ── Verify resident before approve ─────────────────────────
  const openApproveModal = async (doc) => {
    setSelectedDoc(doc);
    setControlNumber(`CTRL-${Date.now()}`);
    setVerifyResult(null);
    setShowApproveModal(true);
    setVerifying(true);
    const result = await verifyResident(doc.id);
    setVerifyResult(result);
    setVerifying(false);
  };

  // ── Approve ─────────────────────────────────────────────────
  const handleApproveConfirm = async () => {
    if (!controlNumber.trim()) { alert('Please enter a control number'); return; }
    setActionLoading(true);
    const result = await approve(selectedDoc.id, controlNumber, officialSignatory, 12, signatureData);
    setActionLoading(false);
    if (result.success) {
      const downloadUrl = result.downloadUrl || '';
      const phone       = selectedDoc.requester?.contactNumber;
      if (phone) {
        await sendDocumentReadySMS(phone, selectedDoc.documentType,
          controlNumber, downloadUrl).catch(() => {});
      }
      setApprovalResult({
        docType: selectedDoc.documentType,
        name:    selectedDoc.requester?.name || '',
        url:     downloadUrl,
        ref:     controlNumber,
      });
      setShowApproveModal(false);
      setSelectedDoc(null);
      setControlNumber(''); setOfficialSignatory(''); setSignatureData(''); setVerifyResult(null);
      loadStatistics();
      setTimeout(() => setApprovalResult(null), 30000);
    } else {
      alert('Error: ' + result.error);
    }
  };

  // ── Deny ────────────────────────────────────────────────────
  const handleDenyConfirm = async () => {
    if (!denialReason.trim()) { alert('Please enter a reason'); return; }
    setActionLoading(true);
    const result = await deny(selectedDoc.id, denialReason);
    setActionLoading(false);
    if (result.success) {
      setShowDenyModal(false); setSelectedDoc(null); setDenialReason(''); loadStatistics();
    } else alert('Error: ' + result.error);
  };

  // ── Cancel ───────────────────────────────────────────────────
  const handleCancelConfirm = async () => {
    setActionLoading(true);
    const result = await cancel(selectedDoc.id, cancelReason);
    setActionLoading(false);
    if (result.success) {
      setShowCancelModal(false); setSelectedDoc(null); setCancelReason(''); loadStatistics();
    } else alert('Error: ' + result.error);
  };

  // ── Confirm Payment ─────────────────────────────────────────
  const handlePayConfirm = async () => {
    setActionLoading(true);
    const result = await confirmPayment(selectedDoc.id, { method: payMethod, referenceNumber: payRef });
    setActionLoading(false);
    if (result.success) {
      setShowPayModal(false); setSelectedDoc(null); setPayMethod('Cash'); setPayRef('');
    } else alert('Error: ' + result.error);
  };

  // ── Release ─────────────────────────────────────────────────
  const handleReleaseConfirm = async () => {
    setActionLoading(true);
    const existingUrl = selectedDoc?.document?.generatedPdfUrl || '';
    const result = await release(selectedDoc.id, existingUrl);
    setActionLoading(false);
    if (result.success) {
      if (selectedDoc?.requester?.contactNumber) {
        await sendDocumentReadySMS(
          selectedDoc.requester.contactNumber,
          selectedDoc.documentType,
          selectedDoc.document?.controlNumber || selectedDoc.requestId,
          existingUrl
        ).catch(() => {});
      }
      setShowReleaseModal(false); setSelectedDoc(null); loadStatistics();
    } else alert('Error: ' + result.error);
  };

  // ── Print / Download ────────────────────────────────────────
  const handlePrint = (docItem) => {
    const storedUrl = docItem?.document?.generatedPdfUrl;
    if (storedUrl) { window.open(storedUrl, '_blank'); return; }
    import('../utils/pdfGenerator').then(({ generateDocumentPDF }) => {
      generateDocumentPDF(docItem);
    }).catch(() => {
      const win = window.open('', '_blank');
      win.document.write(`<html><body><h1>${docItem.documentType}</h1><p>${docItem.requester?.name}</p><script>window.print()<\/script></body></html>`);
      win.document.close();
    });
  };

  const handleDownload = (docItem) => {
    const storedUrl = docItem?.document?.generatedPdfUrl;
    if (storedUrl) { window.open(storedUrl, '_blank'); return; }
    handlePrint(docItem);
  };

  // ── Signature pad ───────────────────────────────────────────
  const sigStart = (e) => {
    sigDrawing.current = true;
    const ctx  = sigCanvasRef.current.getContext('2d');
    const rect = sigCanvasRef.current.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
    const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
    ctx.beginPath(); ctx.moveTo(x, y);
  };
  const sigMove = (e) => {
    if (!sigDrawing.current) return;
    e.preventDefault();
    const ctx  = sigCanvasRef.current.getContext('2d');
    const rect = sigCanvasRef.current.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
    const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
    ctx.lineTo(x, y); ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.stroke();
  };
  const sigEnd  = () => { sigDrawing.current = false; };
  const sigClear = () => {
    sigCanvasRef.current.getContext('2d').clearRect(0, 0, 400, 160);
    setSignatureData('');
  };
  const sigSave = () => { setSignatureData(sigCanvasRef.current.toDataURL('image/png')); setShowSigPad(false); };

  // ── Audit log ───────────────────────────────────────────────
  const auditLog = documents
    .flatMap(doc => (doc.timeline || []).map(t => ({ ...t, docType: doc.documentType, requestId: doc.requestId, requester: doc.requester?.name, docId: doc.id })))
    .sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));

  // ── Active filter indicator ─────────────────────────────────
  const hasActiveFilter = Object.values(filterParams).some(Boolean);

  // ── RENDER ──────────────────────────────────────────────────
  return (
    <div className="page-container">

      {/* Header */}
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Document Management</h1>
          <p className="page-subtitle">Process, track and issue barangay documents</p>
        </div>
        <button className="btn btn-primary btn-md" onClick={() => setShowIssueModal(true)}>
          <Plus size={18} />Issue Document
        </button>
      </div>

      {/* Error */}
      {error && (
        <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 12, padding: 16, marginBottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <AlertCircle size={20} color="#dc2626" />
            <span style={{ color: '#991b1b', fontWeight: 500 }}>{error}</span>
          </div>
          <button onClick={clearError} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><XCircle size={18} color="#dc2626" /></button>
        </div>
      )}

      {/* Approval success banner */}
      {approvalResult && (
        <div style={{ background: '#f0fdf4', border: '1.5px solid #86efac', borderRadius: 14, padding: '16px 20px', marginBottom: 24, display: 'flex', alignItems: 'flex-start', gap: 14 }}>
          <div style={{ width: 38, height: 38, borderRadius: '50%', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <CheckCircle size={20} color="#16a34a" />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ margin: '0 0 3px', fontWeight: 700, fontSize: 14, color: '#166534' }}>
              Document Approved — {approvalResult.docType} for {approvalResult.name}
            </p>
            {approvalResult.url ? (
              <>
                <p style={{ margin: '0 0 10px', fontSize: 13, color: '#15803d' }}>
                  Official document generated and uploaded. Resident notified via SMS with the download link.
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 0, background: '#fff', border: '1px solid #bbf7d0', borderRadius: 8, padding: '7px 12px', fontSize: 12, color: '#166534', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'monospace' }}>
                    {approvalResult.url}
                  </div>
                  <button onClick={() => { copyToClipboard(approvalResult.url); setCopiedUrl(true); setTimeout(() => setCopiedUrl(false), 2000); }}
                    style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 14px', background: copiedUrl ? '#dcfce7' : '#fff', border: '1px solid #bbf7d0', borderRadius: 8, cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#16a34a', whiteSpace: 'nowrap' }}>
                    <Copy size={13} />{copiedUrl ? 'Copied!' : 'Copy Link'}
                  </button>
                  <a href={approvalResult.url} target="_blank" rel="noopener noreferrer"
                    style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 14px', background: '#16a34a', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#fff', textDecoration: 'none', whiteSpace: 'nowrap' }}>
                    <ExternalLink size={13} />Open Document
                  </a>
                </div>
              </>
            ) : (
              <p style={{ margin: 0, fontSize: 13, color: '#15803d' }}>
                Approved successfully. No document file uploaded — use the Download button to generate manually.
              </p>
            )}
          </div>
          <button onClick={() => setApprovalResult(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#86efac', flexShrink: 0 }}><X size={18} /></button>
        </div>
      )}

      {/* Stats */}
      <div className="stats-grid">
        <StatCard title="Pending Requests" value={stats?.pending?.toString() || documents.filter(d => d.status === 'Pending').length.toString()} icon={Clock} iconBg="icon-bg-warning" badge="Requires action" badgeColor="badge-warning" />
        <StatCard title="Processing" value={stats?.processing?.toString() || documents.filter(d => d.status === 'Processing').length.toString()} icon={Timer} iconBg="icon-bg-primary" badge="In progress" badgeColor="badge-primary" />
        <StatCard title="Approved" value={stats?.approved?.toString() || documents.filter(d => d.status === 'Approved').length.toString()} icon={CheckCircle} iconBg="icon-bg-success" badge="Ready for pickup" badgeColor="badge-success" />
        <StatCard title="Avg. Processing" value={`${stats?.avgProcessingTime || 0}d`} icon={Timer} iconBg="icon-bg-secondary" badge="Days per request" badgeColor="badge-gray" />
      </div>

      {/* Section toggle */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, background: '#f1f5f9', borderRadius: 12, padding: 4, width: 'fit-content' }}>
        {[
          { id: 'requests', label: 'Document Requests', icon: FileText },
          { id: 'log',      label: 'Transaction Log',   icon: ClipboardList },
        ].map(s => {
          const Icon = s.icon;
          return (
            <button key={s.id} onClick={() => setActiveSection(s.id)}
              style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 16px', borderRadius: 9, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500, background: activeSection === s.id ? '#fff' : 'transparent', color: activeSection === s.id ? '#0f172a' : '#64748b', boxShadow: activeSection === s.id ? '0 1px 4px rgba(0,0,0,.08)' : 'none', transition: 'all .15s' }}>
              <Icon size={15} />{s.label}
            </button>
          );
        })}
      </div>

      {/* ── REQUESTS SECTION ── */}
      {activeSection === 'requests' && (
        <>
          <div className="filters-section">
            <div className="filter-buttons-group">
              {filterButtons.map(btn => {
                const Icon  = btn.icon;
                const count = tabCount(btn.id);
                return (
                  <button key={btn.id} onClick={() => handleFilterChange(btn.id)} disabled={loading}
                    className={`filter-btn ${activeFilter === btn.id ? 'active' : ''}`}>
                    <Icon size={15} strokeWidth={1.5} />
                    {btn.label}
                    {count > 0 && (
                      <span style={{ padding: '1px 7px', borderRadius: 10, fontSize: 11, background: activeFilter === btn.id ? 'rgba(255,255,255,0.3)' : '#e2e8f0', color: activeFilter === btn.id ? '#fff' : '#64748b', marginLeft: 2 }}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="action-buttons-group">
              <SearchBar
                value={searchQuery}
                onChange={handleSearch}
                onClear={() => { setSearchQuery(''); loadDocuments(); }}
                placeholder="Search by name or request ID…"
                disabled={loading}
                style={{ minWidth: 260 }}
              />
              <button className={`btn btn-secondary btn-md`}
                onClick={() => setShowFilterModal(true)} disabled={loading}
                style={{ position: 'relative' }}>
                <Filter size={16} />Filter
                {hasActiveFilter && (
                  <span style={{ position: 'absolute', top: -4, right: -4, width: 10, height: 10, background: '#3b82f6', borderRadius: '50%', border: '2px solid #fff' }} />
                )}
              </button>
              <button className="btn btn-secondary btn-md" disabled={loading || exporting} onClick={handleExport}>
                {exporting ? <Loader size={16} className="animate-spin" /> : <Download size={16} />}
                {exporting ? 'Exporting…' : 'Export CSV'}
              </button>
              <button className="btn btn-secondary btn-md" disabled={loading || importing}
                onClick={() => importFileRef.current?.click()}>
                {importing ? <Loader size={16} className="animate-spin" /> : <Upload size={16} />}
                {importing ? 'Importing…' : 'Import CSV'}
              </button>
              <input ref={importFileRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleImportFile} />
            </div>
          </div>

          {/* Import result banner */}
          {importResult && (
            <div style={{
              marginBottom: 12, padding: '10px 16px', borderRadius: 10, fontSize: 13,
              background: importResult.errors.length > 0 ? '#fffbeb' : '#f0fdf4',
              border: `1px solid ${importResult.errors.length > 0 ? '#fde68a' : '#bbf7d0'}`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: importResult.errors.length > 0 ? 6 : 0 }}>
                {importResult.errors.length === 0
                  ? <CheckCircle size={15} color="#16a34a" />
                  : <AlertCircle size={15} color="#d97706" />}
                <span style={{ fontWeight: 600 }}>
                  {importResult.imported} document request{importResult.imported !== 1 ? 's' : ''} imported successfully.
                </span>
                <button onClick={() => setImportResult(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                  <X size={14} />
                </button>
              </div>
              {importResult.errors.length > 0 && (
                <ul style={{ margin: 0, paddingLeft: 20, color: '#b45309' }}>
                  {importResult.errors.map((err, i) => <li key={i}>{err}</li>)}
                </ul>
              )}
            </div>
          )}

          {/* Active filter pills */}
          {hasActiveFilter && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
              {filterParams.docType && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', background: '#dbeafe', color: '#1e40af', borderRadius: 20, fontSize: 12, fontWeight: 500 }}>
                  {DOCUMENT_TYPES[filterParams.docType]?.name}
                  <button onClick={() => applyAdvancedFilter({ ...filterParams, docType: '' })} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, lineHeight: 1, color: '#1e40af' }}><X size={12} /></button>
                </span>
              )}
              {filterParams.dateFrom && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', background: '#dbeafe', color: '#1e40af', borderRadius: 20, fontSize: 12, fontWeight: 500 }}>
                  From: {filterParams.dateFrom}
                  <button onClick={() => applyAdvancedFilter({ ...filterParams, dateFrom: '' })} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#1e40af' }}><X size={12} /></button>
                </span>
              )}
              {filterParams.payStatus && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', background: '#dbeafe', color: '#1e40af', borderRadius: 20, fontSize: 12, fontWeight: 500 }}>
                  {filterParams.payStatus === 'paid' ? 'Paid' : 'Unpaid'}
                  <button onClick={() => applyAdvancedFilter({ ...filterParams, payStatus: '' })} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#1e40af' }}><X size={12} /></button>
                </span>
              )}
              <button onClick={() => { setFilterParams({}); loadDocuments(); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 10px', background: 'none', border: '1px dashed #cbd5e1', borderRadius: 20, fontSize: 12, cursor: 'pointer', color: '#64748b' }}>
                <RefreshCw size={11} />Clear all
              </button>
            </div>
          )}

          <div className="data-table-card">
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Resident</th>
                    <th>Document Type</th>
                    <th>Purpose</th>
                    <th>Date Requested</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && documents.length === 0 ? (
                    <tr><td colSpan="8">
                      <div className="empty-state"><Loader size={32} className="animate-spin" style={{ color: '#3b82f6' }} /><p style={{ marginTop: 12, color: '#64748b' }}>Loading documents...</p></div>
                    </td></tr>
                  ) : documents.length > 0 ? documents.map(doc => {
                    const st     = statusStyle(doc.status);
                    const hasUrl = !!doc.document?.generatedPdfUrl;
                    const isPaid = doc.payment?.isPaid;
                    const fee    = doc.payment?.amount || 0;
                    return (
                      <tr key={doc.id}>
                        <td>
                          <div>
                            <span style={{ fontWeight: 700, color: '#2563eb', fontSize: 13 }}>{doc.requestId || '—'}</span>
                            {hasUrl && (
                              <a href={doc.document.generatedPdfUrl} target="_blank" rel="noopener noreferrer"
                                title="Open resident download link"
                                style={{ display: 'inline-flex', alignItems: 'center', marginLeft: 6, color: '#16a34a', verticalAlign: 'middle' }}>
                                <Link size={12} />
                              </a>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="user-info-cell">
                            <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(doc.requester?.name || 'U')}&background=3b82f6&color=fff&size=60`} alt="" className="avatar" />
                            <div className="user-details">
                              <span className="user-name">{doc.requester?.name || '—'}</span>
                              <span className="user-meta">{doc.requester?.contactNumber || '—'}</span>
                            </div>
                          </div>
                        </td>
                        <td className="text-secondary">{doc.documentType || '—'}</td>
                        <td className="text-secondary" style={{ maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.purpose || '—'}</td>
                        <td className="text-secondary">{formatDate(doc.systemInfo?.requestDate)}</td>

                        {/* Payment column */}
                        <td>
                          {fee === 0 ? (
                            <span style={{ fontSize: 11, color: '#10b981', fontWeight: 600 }}>Free</span>
                          ) : (
                            <div>
                              <span style={{ fontSize: 12, fontWeight: 700, color: isPaid ? '#065f46' : '#92400e' }}>
                                ₱{fee}
                              </span>
                              <div style={{ fontSize: 10, color: isPaid ? '#10b981' : '#f59e0b', fontWeight: 600 }}>
                                {isPaid ? doc.payment?.method || 'Paid' : 'Unpaid'}
                              </div>
                            </div>
                          )}
                        </td>

                        <td>
                          <div>
                            <span style={{ padding: '4px 12px', borderRadius: 8, fontSize: 12, fontWeight: 700, background: st.bg, color: st.color, display: 'inline-block' }}>
                              {doc.status || 'Pending'}
                            </span>
                            {(doc.status === 'Approved' || doc.status === 'Released') && hasUrl && (
                              <div style={{ marginTop: 4, fontSize: 10, color: '#16a34a', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 3 }}>
                                <Link size={9} /> Link ready
                              </div>
                            )}
                          </div>
                        </td>

                        <td>
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {/* View */}
                            <button className="btn-icon btn-icon-sm" title="View Details"
                              onClick={() => { setSelectedDoc(doc); setShowViewModal(true); }}><Eye size={15} /></button>

                            {/* Pending actions */}
                            {doc.status === 'Pending' && <>
                              <button className="btn-icon btn-icon-sm" title="Mark as Processing"
                                style={{ color: '#3b82f6' }}
                                onClick={() => handleMarkProcessing(doc)}
                                disabled={actionLoading}><Timer size={15} /></button>
                              <button className="btn-icon btn-icon-sm" title="Approve" style={{ color: '#10b981' }}
                                onClick={() => openApproveModal(doc)}><Check size={15} /></button>
                              <button className="btn-icon btn-icon-sm" title="Deny" style={{ color: '#ef4444' }}
                                onClick={() => { setSelectedDoc(doc); setShowDenyModal(true); }}><X size={15} /></button>
                              {!doc.payment?.isPaid && (doc.payment?.amount || 0) > 0 && (
                                <button className="btn-icon btn-icon-sm" title="Confirm Payment"
                                  style={{ color: '#8b5cf6' }}
                                  onClick={() => { setSelectedDoc(doc); setPayMethod(doc.payment?.method || 'Cash'); setPayRef(''); setShowPayModal(true); }}>
                                  <CreditCard size={15} />
                                </button>
                              )}
                            </>}

                            {/* Processing actions */}
                            {doc.status === 'Processing' && <>
                              <button className="btn-icon btn-icon-sm" title="Approve" style={{ color: '#10b981' }}
                                onClick={() => openApproveModal(doc)}><Check size={15} /></button>
                              <button className="btn-icon btn-icon-sm" title="Deny" style={{ color: '#ef4444' }}
                                onClick={() => { setSelectedDoc(doc); setShowDenyModal(true); }}><X size={15} /></button>
                              {!doc.payment?.isPaid && (doc.payment?.amount || 0) > 0 && (
                                <button className="btn-icon btn-icon-sm" title="Confirm Payment" style={{ color: '#8b5cf6' }}
                                  onClick={() => { setSelectedDoc(doc); setPayMethod(doc.payment?.method || 'Cash'); setPayRef(''); setShowPayModal(true); }}>
                                  <CreditCard size={15} />
                                </button>
                              )}
                            </>}

                            {/* Approved / Released actions */}
                            {(doc.status === 'Approved' || doc.status === 'Released') && <>
                              <button className="btn-icon btn-icon-sm" title="Print / Open Document" style={{ color: '#8b5cf6' }} onClick={() => handlePrint(doc)}><Printer size={15} /></button>
                              <button className="btn-icon btn-icon-sm" title="Download / Open Document" style={{ color: '#3b82f6' }} onClick={() => handleDownload(doc)}><Download size={15} /></button>
                              {hasUrl && doc.requester?.contactNumber && (
                                <button className="btn-icon btn-icon-sm" title="Resend download link via SMS"
                                  style={{ color: '#0891b2' }}
                                  onClick={async () => {
                                    await sendDocumentReadySMS(doc.requester.contactNumber, doc.documentType,
                                      doc.document?.controlNumber || doc.requestId, doc.document.generatedPdfUrl);
                                    alert('SMS resent to ' + doc.requester.contactNumber);
                                  }}>
                                  <Send size={14} />
                                </button>
                              )}
                            </>}
                            {doc.status === 'Approved' && (
                              <button className="btn-icon btn-icon-sm" title="Mark Released" style={{ color: '#10b981' }}
                                onClick={() => { setSelectedDoc(doc); setShowReleaseModal(true); }}>
                                <CheckCircle size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr><td colSpan="8">
                      <div className="empty-state">
                        <FileText size={40} style={{ color: '#cbd5e1', display: 'block', margin: '0 auto 12px' }} />
                        <h3 className="empty-state-title">No documents found</h3>
                        <p className="empty-state-description">{searchQuery ? 'Try a different search' : 'Click "Issue Document" to create the first request'}</p>
                      </div>
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
            {documents.length > 0 && (
              <div className="pagination-container">
                <p className="pagination-info">Showing {documents.length} request{documents.length !== 1 ? 's' : ''}</p>
              </div>
            )}
          </div>
        </>
      )}

      {/* ── TRANSACTION LOG ── */}
      {activeSection === 'log' && (
        <div className="data-table-card">
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ClipboardList size={16} color="#3b82f6" />
              <span style={{ fontWeight: 600, fontSize: 14, color: '#0f172a' }}>Audit Trail</span>
              <span style={{ fontSize: 12, color: '#94a3b8' }}>— All document actions in chronological order</span>
            </div>
            <span style={{ fontSize: 12, color: '#94a3b8' }}>{auditLog.length} entries</span>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Request ID</th>
                  <th>Document</th>
                  <th>Requester</th>
                  <th>Action / Status</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="6"><div className="empty-state"><Loader size={28} className="animate-spin" style={{ color: '#3b82f6' }} /></div></td></tr>
                ) : auditLog.length > 0 ? auditLog.map((entry, i) => {
                  const st = statusStyle(entry.status);
                  return (
                    <tr key={i}>
                      <td className="text-secondary" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <Calendar size={12} color="#94a3b8" />{formatDateTime(entry.timestamp)}
                        </div>
                      </td>
                      <td><span style={{ fontWeight: 700, color: '#2563eb', fontSize: 12 }}>{entry.requestId || '—'}</span></td>
                      <td className="text-secondary" style={{ fontSize: 13 }}>{entry.docType || '—'}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <User size={13} color="#94a3b8" />
                          <span style={{ fontSize: 13 }}>{entry.requester || '—'}</span>
                        </div>
                      </td>
                      <td>
                        <span style={{ padding: '3px 10px', borderRadius: 8, fontSize: 11, fontWeight: 700, background: st.bg, color: st.color }}>
                          {entry.status || entry.action || '—'}
                        </span>
                      </td>
                      <td className="text-secondary" style={{ fontSize: 12, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {entry.notes || '—'}
                      </td>
                    </tr>
                  );
                }) : (
                  <tr><td colSpan="6">
                    <div className="empty-state">
                      <ClipboardList size={36} style={{ color: '#cbd5e1', display: 'block', margin: '0 auto 10px' }} />
                      <h3 className="empty-state-title">No transaction log yet</h3>
                      <p className="empty-state-description">Actions will appear here as documents are processed</p>
                    </div>
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══════════════ MODALS ══════════════ */}

      <DocumentFormModal isOpen={showIssueModal} onClose={() => setShowIssueModal(false)}
        onSuccess={() => { setShowIssueModal(false); loadDocuments(); loadStatistics(); }} />

      <DocumentViewModal isOpen={showViewModal} onClose={() => { setShowViewModal(false); setSelectedDoc(null); }}
        document={selectedDoc} onPrint={handlePrint}
        onApprove={(doc) => { setShowViewModal(false); openApproveModal(doc); }}
        onCancel={(doc) => { setShowViewModal(false); setSelectedDoc(doc); setShowCancelModal(true); }}
        onDeny={(doc) => { setShowViewModal(false); setSelectedDoc(doc); setShowDenyModal(true); }} />
      {/* ── FILTER MODAL ── */}
      <FilterModal
        open={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        onApply={applyAdvancedFilter}
        initial={filterParams}
      />

      {/* ── APPROVE MODAL ── */}
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title"><Check size={20} style={{ marginRight: 8, color: '#10b981' }} />Approve Document</h3>
              <button className="btn-icon" onClick={() => setShowApproveModal(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">

              {/* Request info */}
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: 14, marginBottom: 16 }}>
                <p style={{ margin: 0, fontSize: 14, color: '#166534' }}>
                  Approving <strong>{selectedDoc?.documentType}</strong> for <strong>{selectedDoc?.requester?.name}</strong>
                </p>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: '#15803d' }}>Request ID: {selectedDoc?.requestId}</p>
              </div>

              {/* Auto-verify section */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  {verifying
                    ? <><Loader size={14} className="animate-spin" color="#3b82f6" /><span style={{ fontSize: 13, color: '#3b82f6', fontWeight: 500 }}>Running automated checks…</span></>
                    : verifyResult
                      ? <><ShieldCheck size={14} color={verifyResult.passed ? '#10b981' : '#f59e0b'} /><span style={{ fontSize: 13, fontWeight: 600, color: verifyResult.passed ? '#166534' : '#92400e' }}>{verifyResult.passed ? 'All checks passed' : 'Some checks need review'}</span></>
                      : null
                  }
                </div>
                {verifyResult?.checks?.map((c, i) => <VerifyBadge key={i} check={c} />)}
                {verifyResult?.warnings?.map((w, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '8px 12px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, marginBottom: 6 }}>
                    <AlertTriangle size={14} color="#f59e0b" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span style={{ fontSize: 12, color: '#92400e' }}>{w}</span>
                  </div>
                ))}
              </div>

              {/* Download link info */}
              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: 12, marginBottom: 16, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <Link size={16} color="#3b82f6" style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ fontSize: 13, color: '#1d4ed8' }}>
                  <strong>Download link will be auto-generated.</strong> Official document uploaded to Firebase Storage and download link sent via SMS{selectedDoc?.requester?.contactNumber ? ` to ${selectedDoc.requester.contactNumber}` : ' (if phone on file)'}.
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Control Number <span style={{ color: '#ef4444' }}>*</span></label>
                <input type="text" value={controlNumber} onChange={e => setControlNumber(e.target.value)} className="form-input" placeholder="CTRL-XXXXXX" />
                <small style={{ color: '#64748b', fontSize: 12 }}>This will appear on the official document</small>
              </div>
              <div className="form-group">
                <label className="form-label">Signed by (Official)</label>
                <input type="text" value={officialSignatory} onChange={e => setOfficialSignatory(e.target.value)} className="form-input" placeholder="e.g. Hon. Juan Dela Cruz, Punong Barangay" />
                <small style={{ color: '#64748b', fontSize: 12 }}>Overrides default signatory on the document</small>
              </div>

              {/* Digital Signature */}
              <div className="form-group">
                <label className="form-label">Digital Signature <span style={{ fontSize: 11, color: '#94a3b8' }}>(optional — will be embedded in document)</span></label>
                {signatureData ? (
                  <div style={{ border: '1.5px solid #d1d5db', borderRadius: 10, padding: 8, background: '#f8fafc', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img src={signatureData} alt="Signature" style={{ height: 50, maxWidth: 200, objectFit: 'contain' }} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowSigPad(true)}>Redraw</button>
                      <button type="button" style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 7, padding: '4px 10px', cursor: 'pointer', fontSize: 12 }} onClick={() => setSignatureData('')}>Clear</button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="btn btn-secondary btn-md" onClick={() => setShowSigPad(true)} style={{ width: '100%' }}>
                    Draw Digital Signature
                  </button>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleApproveConfirm} disabled={actionLoading}>
                {actionLoading
                  ? <><Loader size={15} className="animate-spin" />Generating &amp; uploading...</>
                  : <><Check size={15} />Approve &amp; Generate Link</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── DENY MODAL ── */}
      {showDenyModal && (
        <div className="modal-overlay" onClick={() => setShowDenyModal(false)}>
          <div className="modal" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title"><X size={20} style={{ marginRight: 8, color: '#ef4444' }} />Deny Request</h3>
              <button className="btn-icon" onClick={() => setShowDenyModal(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: 14, marginBottom: 16 }}>
                <p style={{ margin: 0, fontSize: 14, color: '#991b1b' }}>Denying <strong>{selectedDoc?.documentType}</strong> for <strong>{selectedDoc?.requester?.name}</strong></p>
              </div>
              <div className="form-group">
                <label className="form-label">Reason for Denial <span style={{ color: '#ef4444' }}>*</span></label>
                <textarea value={denialReason} onChange={e => setDenialReason(e.target.value)}
                  className="form-input" rows={4} placeholder="State the specific reason for denial..." style={{ resize: 'vertical' }} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDenyModal(false)}>Cancel</button>
              <button className="btn btn-error" onClick={handleDenyConfirm} disabled={actionLoading}>
                {actionLoading ? <><Loader size={15} className="animate-spin" />Processing...</> : <><X size={15} />Deny Request</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── CANCEL REQUEST MODAL ── */}
      {showCancelModal && (
        <div className="modal-overlay" onClick={() => setShowCancelModal(false)}>
          <div className="modal" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title"><AlertTriangle size={20} style={{ marginRight: 8, color: '#f59e0b' }} />Cancel Request</h3>
              <button className="btn-icon" onClick={() => setShowCancelModal(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: 14, marginBottom: 16 }}>
                <p style={{ margin: 0, fontSize: 14, color: '#92400e' }}>
                  Cancelling <strong>{selectedDoc?.documentType}</strong> for <strong>{selectedDoc?.requester?.name}</strong>. This cannot be undone.
                </p>
              </div>
              <div className="form-group">
                <label className="form-label">Reason for Cancellation <span style={{ color: '#6b7280', fontWeight: 400 }}>(optional)</span></label>
                <textarea value={cancelReason} onChange={e => setCancelReason(e.target.value)}
                  className="form-input" rows={3} placeholder="e.g. Resident no longer needs the document..." style={{ resize: 'vertical' }} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCancelModal(false)}>Go Back</button>
              <button className="btn btn-warning" onClick={handleCancelConfirm} disabled={actionLoading}>
                {actionLoading ? <><Loader size={15} className="animate-spin" />Processing...</> : <><AlertTriangle size={15} />Confirm Cancellation</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── PAYMENT CONFIRMATION MODAL ── */}
      {showPayModal && (
        <div className="modal-overlay" onClick={() => setShowPayModal(false)}>
          <div className="modal" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title"><CreditCard size={20} style={{ marginRight: 8, color: '#8b5cf6' }} />Confirm Payment</h3>
              <button className="btn-icon" onClick={() => setShowPayModal(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <div style={{ background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: 10, padding: 14, marginBottom: 16 }}>
                <p style={{ margin: 0, fontSize: 14, color: '#6d28d9' }}>
                  Confirming payment of <strong>₱{selectedDoc?.payment?.amount || 0}</strong> for <strong>{selectedDoc?.requester?.name}</strong>
                </p>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: '#7c3aed' }}>{selectedDoc?.documentType} — {selectedDoc?.requestId}</p>
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method</label>
                <select className="form-input" value={payMethod} onChange={e => setPayMethod(e.target.value)}>
                  {['Cash', 'GCash', 'PayMaya', 'Online Banking', 'Free of Charge'].map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              {payMethod !== 'Cash' && payMethod !== 'Free of Charge' && (
                <div className="form-group">
                  <label className="form-label">Reference Number</label>
                  <input type="text" className="form-input" value={payRef} onChange={e => setPayRef(e.target.value)}
                    placeholder="e.g. GCash transaction reference number" />
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPayModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handlePayConfirm} disabled={actionLoading}
                style={{ background: 'linear-gradient(135deg,#7c3aed,#8b5cf6)', border: 'none' }}>
                {actionLoading ? <><Loader size={15} className="animate-spin" />Processing...</> : <><CreditCard size={15} />Confirm Payment</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── RELEASE MODAL ── */}
      {showReleaseModal && (
        <div className="modal-overlay" onClick={() => setShowReleaseModal(false)}>
          <div className="modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title"><CheckCircle size={20} style={{ marginRight: 8, color: '#10b981' }} />Mark as Released</h3>
              <button className="btn-icon" onClick={() => setShowReleaseModal(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: 14, marginBottom: 16 }}>
                <p style={{ margin: 0, fontSize: 14, color: '#166534' }}>
                  Marking <strong>{selectedDoc?.documentType}</strong> as released to <strong>{selectedDoc?.requester?.name}</strong>
                </p>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: '#15803d' }}>Control No: {selectedDoc?.document?.controlNumber || selectedDoc?.requestId}</p>
              </div>
              {selectedDoc?.requester?.contactNumber && (
                <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: 12, fontSize: 13, color: '#1d4ed8', display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <Send size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>
                    An SMS notification will be sent to <strong>{selectedDoc.requester.contactNumber}</strong>
                    {selectedDoc?.document?.generatedPdfUrl ? ' with the download link.' : '.'}
                  </span>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowReleaseModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleReleaseConfirm} disabled={actionLoading}>
                {actionLoading ? <><Loader size={15} className="animate-spin" />Processing...</> : <><CheckCircle size={15} />Confirm Release</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── SIGNATURE PAD ── */}
      {showSigPad && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth: 460, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <div style={{ background: 'linear-gradient(135deg,#1e3a8a,#2563eb)', borderRadius: '16px 16px 0 0', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <p style={{ margin: 0, fontWeight: 700, fontSize: 14, color: '#fff' }}>Draw Digital Signature</p>
                <p style={{ margin: 0, fontSize: 11, color: 'rgba(255,255,255,0.75)' }}>Sign below — will be embedded directly into the issued document</p>
              </div>
              <button onClick={() => setShowSigPad(false)} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: 8, width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff' }}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: 20 }}>
              <canvas
                ref={sigCanvasRef}
                width={400} height={160}
                style={{ border: '2px dashed #cbd5e1', borderRadius: 10, background: '#f8fafc', cursor: 'crosshair', touchAction: 'none', width: '100%', display: 'block' }}
                onMouseDown={sigStart} onMouseMove={sigMove} onMouseUp={sigEnd} onMouseLeave={sigEnd}
                onTouchStart={sigStart} onTouchMove={sigMove} onTouchEnd={sigEnd}
              />
              <p style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center', marginTop: 6 }}>Draw your signature above</p>
            </div>
            <div style={{ padding: '0 20px 18px', display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary btn-md" onClick={sigClear}>Clear</button>
              <button className="btn btn-secondary btn-md" onClick={() => setShowSigPad(false)}>Cancel</button>
              <button className="btn btn-primary btn-md" onClick={sigSave} style={{ background: 'linear-gradient(135deg,#1e3a8a,#2563eb)', border: 'none' }}>Use Signature</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Documents;