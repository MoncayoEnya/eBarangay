// src/hooks/useDocuments.js
import { useState, useCallback } from 'react';
import { useAuth } from './useAuth';
import {
  createDocumentRequest,
  getDocumentById,
  getAllDocuments,
  searchDocuments,
  updateDocumentStatus,
  approveDocument,
  denyDocument,
  cancelDocument,
  confirmPayment,
  releaseDocument,
  deleteDocument,
  getDocumentStatistics
} from '../services/documentsService';

export const useDocuments = () => {
  const { currentUser } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);

  // Load all documents
  const loadDocuments = useCallback(async (filters = {}) => {
    setLoading(true);
    setError(null);

    try {
      const result = await getAllDocuments(filters);

      if (result.success) {
        setDocuments(result.data);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Search documents
  const search = useCallback(async (searchTerm) => {
    setLoading(true);
    setError(null);

    try {
      const result = await searchDocuments(searchTerm);

      if (result.success) {
        setDocuments(result.data);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Get single document
  const getDocument = useCallback(async (documentId) => {
    setLoading(true);
    setError(null);

    try {
      const result = await getDocumentById(documentId);

      if (result.success) {
        return result.data;
      } else {
        setError(result.error);
        return null;
      }
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Create new document request
  const create = useCallback(async (requestData) => {
    setLoading(true);
    setError(null);

    try {
      const result = await createDocumentRequest(requestData, currentUser.uid);

      if (result.success) {
        await loadDocuments();
        return { success: true, requestId: result.requestId };
      } else {
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, [currentUser, loadDocuments]);

  // Update status
  const updateStatus = useCallback(async (documentId, newStatus, notes = '') => {
    setLoading(true);
    setError(null);

    try {
      const result = await updateDocumentStatus(documentId, newStatus, currentUser.uid, notes);

      if (result.success) {
        setDocuments(prev =>
          prev.map(d => d.id === documentId ? { ...d, status: newStatus } : d)
        );
        return { success: true };
      } else {
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  // Approve document
  const approve = useCallback(async (documentId, controlNumber, signatory = '', validityMonths = 12, signatureImage = '') => {
    setLoading(true);
    setError(null);

    try {
      // 15-second timeout so a hanging Firebase Storage upload never freezes the UI
      const result = await Promise.race([
        approveDocument(documentId, currentUser.uid, controlNumber, signatory, validityMonths, signatureImage),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Upload timed out. Document status was saved — please refresh.')), 15000)
        ),
      ]);

      if (result.success) {
        await loadDocuments();
        return { success: true, downloadUrl: result.downloadUrl || '' };
      } else {
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, [currentUser, loadDocuments]);

  // Deny document
  const deny = useCallback(async (documentId, reason) => {
    setLoading(true);
    setError(null);

    try {
      const result = await denyDocument(documentId, currentUser.uid, reason);

      if (result.success) {
        await loadDocuments();
        return { success: true };
      } else {
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, [currentUser, loadDocuments]);

  // Cancel document request
  const cancelDocumentAction = useCallback(async (documentId, reason = '') => {
    setLoading(true);
    setError(null);

    try {
      const result = await cancelDocument(documentId, currentUser.uid, reason);

      if (result.success) {
        await loadDocuments();
        return { success: true };
      } else {
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, [currentUser, loadDocuments]);

  // Confirm payment
  const confirmPaymentAction = useCallback(async (documentId, paymentData) => {
    setLoading(true);
    setError(null);

    try {
      const result = await confirmPayment(documentId, currentUser.uid, paymentData);

      if (result.success) {
        await loadDocuments();
        return { success: true };
      } else {
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, [currentUser, loadDocuments]);

  // Release document
  const release = useCallback(async (documentId, pdfUrl) => {
    setLoading(true);
    setError(null);

    try {
      const result = await releaseDocument(documentId, currentUser.uid, pdfUrl);

      if (result.success) {
        await loadDocuments();
        return { success: true };
      } else {
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, [currentUser, loadDocuments]);

  // Delete document
  const remove = useCallback(async (documentId) => {
    setLoading(true);
    setError(null);

    try {
      const result = await deleteDocument(documentId);

      if (result.success) {
        setDocuments(prev => prev.filter(d => d.id !== documentId));
        return { success: true };
      } else {
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, []);

  // Mark document as Processing
  const markProcessing = useCallback(async (documentId) => {
    setLoading(true);
    setError(null);
    try {
      const result = await updateDocumentStatus(documentId, 'Processing', currentUser.uid, 'Marked as processing');
      if (result.success) {
        setDocuments(prev =>
          prev.map(d => d.id === documentId ? { ...d, status: 'Processing' } : d)
        );
        return { success: true };
      } else {
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  // Verify resident checks before approval
  const verifyResident = useCallback(async (documentId) => {
    try {
      const result = await getDocumentById(documentId);
      if (!result.success) return { passed: false, checks: [], warnings: ['Could not load document data'] };

      const doc = result.data;
      const checks = [];
      const warnings = [];

      // Check: has requester name
      checks.push({ label: 'Requester name on file', passed: !!doc.requester?.name });

      // Check: has contact number
      checks.push({ label: 'Contact number on file', passed: !!doc.requester?.contactNumber });

      // Check: payment status
      const isPaid = doc.payment?.isPaid || doc.payment?.method === 'Free of Charge' || (doc.payment?.amount || 0) === 0;
      checks.push({ label: 'Payment verified', passed: isPaid });
      if (!isPaid) warnings.push('Payment has not been confirmed yet. You may still approve, but note it is unpaid.');

      // Check: has purpose
      checks.push({ label: 'Purpose stated', passed: !!doc.purpose });

      const passed = checks.every(c => c.passed);
      return { passed, checks, warnings };
    } catch (err) {
      return { passed: false, checks: [], warnings: [`Verification error: ${err.message}`] };
    }
  }, []);

  // Export documents as CSV
  const exportCSV = useCallback(async () => {
    try {
      const result = await getAllDocuments({ limit: 500 });
      if (!result.success) return;

      const rows = result.data.map(d => ({
        'Request ID':     d.requestId || '',
        'Document Type':  d.documentType || '',
        'Requester':      d.requester?.name || '',
        'Contact':        d.requester?.contactNumber || '',
        'Status':         d.status || '',
        'Purpose':        d.purpose || '',
        'Control No':     d.document?.controlNumber || '',
        'Payment Method': d.payment?.method || '',
        'Paid':           d.payment?.isPaid ? 'Yes' : 'No',
      }));

      const header = Object.keys(rows[0] || {}).join(',');
      const body   = rows.map(r => Object.values(r).map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
      const csv    = `${header}\n${body}`;
      const blob   = new Blob([csv], { type: 'text/csv' });
      const url    = URL.createObjectURL(blob);
      const a      = document.createElement('a');
      a.href = url; a.download = `documents-${Date.now()}.csv`; a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed:', err);
    }
  }, []);

  // Load statistics
  const loadStatistics = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await getDocumentStatistics();

      if (result.success) {
        setStats(result.data);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    documents,
    loading,
    error,
    stats,
    loadDocuments,
    search,
    getDocument,
    create,
    updateStatus,
    approve,
    deny,
    cancel: cancelDocumentAction,
    confirmPayment: confirmPaymentAction,
    release,
    remove,
    loadStatistics,
    markProcessing,
    verifyResident,
    exportCSV,
    clearError: () => setError(null),
  };
};

export default useDocuments;