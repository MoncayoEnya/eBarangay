// src/services/householdService.js
import {
  collection, doc, addDoc, updateDoc, deleteDoc,
  getDoc, getDocs, query, where, orderBy, limit,
  serverTimestamp, writeBatch
} from 'firebase/firestore';
import { db } from './firebase';

const COLLECTION = 'households';

/**
 * Firestore Schema for Households:
 * {
 *   id: string (auto-generated)
 *   householdNumber: string  e.g. "HH-2025-0001"
 *   name: string             e.g. "Santos Family Household"
 *   address: string
 *   purok: string
 *   headId: string           residentId of household head
 *   headName: string
 *   members: [{ residentId, relationship }]
 *   memberCount: number      total including head
 *   systemInfo: { createdAt, updatedAt, createdBy, updatedBy, status }
 * }
 */

// ── Generate household number ─────────────────────────────────────────────────
const generateHouseholdNumber = async () => {
  const year = new Date().getFullYear();
  const ref  = collection(db, COLLECTION);
  const q    = query(ref, orderBy('systemInfo.createdAt', 'desc'), limit(1));
  const snap = await getDocs(q);
  let last   = 0;
  if (!snap.empty) {
    const num = snap.docs[0].data().householdNumber || '';
    const parts = num.split('-');
    if (parts.length === 3) last = parseInt(parts[2]) || 0;
  }
  return `HH-${year}-${String(last + 1).padStart(4, '0')}`;
};

// ── CREATE ─────────────────────────────────────────────────────────────────────
export const addHousehold = async (data, userId) => {
  try {
    const householdNumber = await generateHouseholdNumber();
    const payload = {
      householdNumber,
      name:        data.name        || '',
      address:     data.address     || '',
      purok:       data.purok       || '',
      headId:      data.headId      || null,
      headName:    data.headName    || '',
      members:     data.members?.filter(m => m.residentId) || [],
      memberCount: (data.members?.filter(m => m.residentId).length || 0) + (data.headId ? 1 : 0),
      systemInfo: {
        status:    'Active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: userId || null,
        updatedBy: userId || null,
      },
    };
    const docRef = await addDoc(collection(db, COLLECTION), payload);

    // Update each resident's household reference in a batch
    if (payload.headId || payload.members.length) {
      const batch = writeBatch(db);
      const residentIds = [
        ...(payload.headId ? [{ id: payload.headId, rel: 'Head', isHead: true }] : []),
        ...payload.members.map(m => ({ id: m.residentId, rel: m.relationship, isHead: false })),
      ];
      residentIds.forEach(({ id, rel, isHead }) => {
        const rRef = doc(db, 'residents', id);
        batch.update(rRef, {
          'household.householdId':      docRef.id,
          'household.relationToHead':   rel,
          'household.isHouseholdHead':  isHead,
        });
      });
      await batch.commit();
    }

    return { success: true, id: docRef.id, householdNumber };
  } catch (err) {
    console.error('addHousehold:', err);
    return { success: false, error: err.message };
  }
};

// ── READ ALL ──────────────────────────────────────────────────────────────────
export const getAllHouseholds = async () => {
  try {
    const q    = query(collection(db, COLLECTION), orderBy('purok'), orderBy('name'));
    const snap = await getDocs(q);
    return {
      success: true,
      data: snap.docs.map(d => ({ id: d.id, ...d.data() })),
    };
  } catch (err) {
    console.error('getAllHouseholds:', err);
    return { success: false, error: err.message };
  }
};

// ── READ ONE ──────────────────────────────────────────────────────────────────
export const getHouseholdById = async (id) => {
  try {
    const snap = await getDoc(doc(db, COLLECTION, id));
    if (!snap.exists()) return { success: false, error: 'Not found' };
    return { success: true, data: { id: snap.id, ...snap.data() } };
  } catch (err) {
    return { success: false, error: err.message };
  }
};

// ── READ BY PUROK ─────────────────────────────────────────────────────────────
export const getHouseholdsByPurok = async (purok) => {
  try {
    const q    = query(collection(db, COLLECTION), where('purok', '==', purok));
    const snap = await getDocs(q);
    return { success: true, data: snap.docs.map(d => ({ id: d.id, ...d.data() })) };
  } catch (err) {
    return { success: false, error: err.message };
  }
};

// ── UPDATE ────────────────────────────────────────────────────────────────────
export const updateHousehold = async (id, data, userId) => {
  try {
    // Fetch current to diff members
    const currentSnap = await getDoc(doc(db, COLLECTION, id));
    const current     = currentSnap.exists() ? currentSnap.data() : {};

    const newMembers  = data.members?.filter(m => m.residentId) || [];
    const memberCount = newMembers.length + 1;

    await updateDoc(doc(db, COLLECTION, id), {
      name:        data.name     || current.name,
      address:     data.address  ?? current.address,
      purok:       data.purok    ?? current.purok,
      headId:      data.headId   ?? current.headId,
      headName:    data.headName ?? current.headName,
      members:     newMembers,
      memberCount,
      'systemInfo.updatedAt': serverTimestamp(),
      'systemInfo.updatedBy': userId || null,
    });

    // Sync household references on changed residents
    const oldIds = new Set([current.headId, ...(current.members || []).map(m => m.residentId)].filter(Boolean));
    const newIds = new Set([data.headId, ...newMembers.map(m => m.residentId)].filter(Boolean));
    const batch  = writeBatch(db);

    // Removed from household → clear
    oldIds.forEach(rid => {
      if (!newIds.has(rid)) {
        batch.update(doc(db, 'residents', rid), {
          'household.householdId':     null,
          'household.relationToHead':  '',
          'household.isHouseholdHead': false,
        });
      }
    });

    // Added/kept → set
    if (data.headId) {
      batch.update(doc(db, 'residents', data.headId), {
        'household.householdId':     id,
        'household.relationToHead':  'Head',
        'household.isHouseholdHead': true,
      });
    }
    newMembers.forEach(m => {
      batch.update(doc(db, 'residents', m.residentId), {
        'household.householdId':     id,
        'household.relationToHead':  m.relationship,
        'household.isHouseholdHead': false,
      });
    });

    await batch.commit();
    return { success: true };
  } catch (err) {
    console.error('updateHousehold:', err);
    return { success: false, error: err.message };
  }
};

// ── DELETE (soft) ─────────────────────────────────────────────────────────────
export const deleteHousehold = async (id, userId) => {
  try {
    await updateDoc(doc(db, COLLECTION, id), {
      'systemInfo.status':    'Inactive',
      'systemInfo.updatedAt': serverTimestamp(),
      'systemInfo.updatedBy': userId || null,
    });
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
};

// ── STATISTICS ────────────────────────────────────────────────────────────────
export const getHouseholdStatistics = async () => {
  try {
    const snap = await getDocs(collection(db, COLLECTION));
    const stats = { total: 0, byPurok: {}, avgSize: 0, totalMembers: 0 };
    snap.docs.forEach(d => {
      const h = d.data();
      if (h.systemInfo?.status === 'Inactive') return;
      stats.total++;
      stats.totalMembers += h.memberCount || 1;
      const p = h.purok || 'Unassigned';
      stats.byPurok[p] = (stats.byPurok[p] || 0) + 1;
    });
    stats.avgSize = stats.total ? (stats.totalMembers / stats.total).toFixed(1) : 0;
    return { success: true, data: stats };
  } catch (err) {
    return { success: false, error: err.message };
  }
};

export default {
  addHousehold, getAllHouseholds, getHouseholdById,
  getHouseholdsByPurok, updateHousehold, deleteHousehold,
  getHouseholdStatistics,
};