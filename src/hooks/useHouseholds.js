// src/hooks/useHouseholds.js
import { useState, useCallback } from 'react';
import { useAuth } from './useAuth';
import {
  addHousehold, getAllHouseholds, getHouseholdById,
  getHouseholdsByPurok, updateHousehold, deleteHousehold,
  getHouseholdStatistics,
} from '../services/householdService';

export const useHouseholds = () => {
  const { currentUser } = useAuth();
  const [households, setHouseholds] = useState([]);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState(null);
  const [stats, setStats]           = useState(null);

  const uid = currentUser?.uid || null;

  // ── Load all ───────────────────────────────────────────────
  const loadHouseholds = useCallback(async () => {
    setLoading(true); setError(null);
    const result = await getAllHouseholds();
    if (result.success) setHouseholds(result.data);
    else setError(result.error);
    setLoading(false);
  }, []);

  // ── Filter by purok ────────────────────────────────────────
  const loadByPurok = useCallback(async (purok) => {
    setLoading(true); setError(null);
    const result = await getHouseholdsByPurok(purok);
    if (result.success) setHouseholds(result.data);
    else setError(result.error);
    setLoading(false);
  }, []);

  // ── Create ─────────────────────────────────────────────────
  const create = useCallback(async (data) => {
    setLoading(true); setError(null);
    const result = await addHousehold(data, uid);
    if (!result.success) setError(result.error);
    setLoading(false);
    return result;
  }, [uid]);

  // ── Update ─────────────────────────────────────────────────
  const update = useCallback(async (id, data) => {
    setLoading(true); setError(null);
    const result = await updateHousehold(id, data, uid);
    if (result.success) {
      setHouseholds(prev => prev.map(h => h.id === id ? { ...h, ...data } : h));
    } else setError(result.error);
    setLoading(false);
    return result;
  }, [uid]);

  // ── Remove ─────────────────────────────────────────────────
  const remove = useCallback(async (id) => {
    setLoading(true); setError(null);
    const result = await deleteHousehold(id, uid);
    if (result.success) setHouseholds(prev => prev.filter(h => h.id !== id));
    else setError(result.error);
    setLoading(false);
    return result;
  }, [uid]);

  // ── Statistics ─────────────────────────────────────────────
  const loadStatistics = useCallback(async () => {
    const result = await getHouseholdStatistics();
    if (result.success) setStats(result.data);
  }, []);

  // ── Search (client-side) ───────────────────────────────────
  const search = useCallback((term) => {
    if (!term.trim()) { loadHouseholds(); return; }
    const t = term.toLowerCase();
    setHouseholds(prev => prev.filter(h =>
      h.name?.toLowerCase().includes(t) ||
      h.headName?.toLowerCase().includes(t) ||
      h.purok?.toLowerCase().includes(t) ||
      h.address?.toLowerCase().includes(t) ||
      h.householdNumber?.toLowerCase().includes(t)
    ));
  }, [loadHouseholds]);

  return {
    households, loading, error, stats,
    loadHouseholds, loadByPurok, create, update, remove,
    loadStatistics, search,
    clearError: () => setError(null),
  };
};

export default useHouseholds;