// src/hooks/useBarangayConfig.js
// Reads the active barangay from Firestore settings and exposes
// real sitios, GPS points, and map bounds for that barangay.
//
// Priority order for ALL location data:
//   1. Firebase landmarks (set by officials in Settings → Map Landmarks)
//   2. Hardcoded cebuBarangays.js (fallback if nothing pinned yet)

import { useState, useEffect, useCallback } from 'react';
import { doc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db } from '../services/firebase';
import {
  CEBU_BARANGAYS,
  CEBU_BARANGAY_NAMES,
  getSitios,
  getGPSPoints,
  getMapBounds,
} from '../data/cebuBarangays';

const SETTINGS_DOC  = 'barangay_profile';
const LANDMARKS_DOC = 'landmarks';
const SETTINGS_COL  = 'settings';

export const useBarangayConfig = () => {
  const [barangayName,      setBarangayName]      = useState('');
  const [loading,           setLoading]           = useState(true);
  const [firebaseLandmarks, setFirebaseLandmarks] = useState(null); // null = not loaded yet

  // ── Subscribe to barangay profile ──────────────────────────────────────────
  useEffect(() => {
    const ref   = doc(db, SETTINGS_COL, SETTINGS_DOC);
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        const name = snap.data().barangayName || '';
        setBarangayName(name);
        if (name) localStorage.setItem('active_barangay', name);
      } else {
        setBarangayName(localStorage.getItem('active_barangay') || '');
      }
      setLoading(false);
    }, () => {
      setBarangayName(localStorage.getItem('active_barangay') || '');
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // ── Subscribe to official landmarks (Settings → Map Landmarks) ─────────────
  useEffect(() => {
    const ref   = doc(db, SETTINGS_COL, LANDMARKS_DOC);
    const unsub = onSnapshot(ref, (snap) => {
      setFirebaseLandmarks(snap.exists() ? (snap.data().list || []) : []);
    }, () => {
      setFirebaseLandmarks([]);
    });
    return () => unsub();
  }, []);

  const config = CEBU_BARANGAYS[barangayName] || null;

  // ── hasCustomLandmarks ─────────────────────────────────────────────────────
  // true only when officials have saved at least 1 landmark
  const hasCustomLandmarks = firebaseLandmarks !== null && firebaseLandmarks.length > 0;

  // ── gpsPoints ──────────────────────────────────────────────────────────────
  // Used by: BarangayMap, DRRM map, Waste route optimizer, Settings map preview
  const gpsPoints = (() => {
    if (firebaseLandmarks === null) {
      // Still loading — show hardcoded as placeholder
      return config ? getGPSPoints(barangayName) : [];
    }
    if (hasCustomLandmarks) {
      // Use official Firebase pins
      return firebaseLandmarks
        .filter(lm => lm.lat && lm.lng)
        .map(lm => ({
          lat:       lm.lat,
          lng:       lm.lng,
          label:     lm.name,
          type:      lm.type || 'sitio',
          floodRisk: lm.floodRisk || false,
        }));
    }
    // No Firebase landmarks yet — fall back to hardcoded
    return config ? getGPSPoints(barangayName) : [];
  })();

  // ── sitios ─────────────────────────────────────────────────────────────────
  // Name list used by: address dropdowns in Residents, Incidents, Announcements,
  // WasteManagement puroks, DRRM puroks, Social Welfare
  const sitios = (() => {
    if (hasCustomLandmarks) {
      // Derive sitio names from Firebase landmarks (only sitio-type entries)
      const names = firebaseLandmarks
        .filter(lm => lm.type === 'sitio')
        .map(lm => lm.name);
      // If officials only pinned hall+MRF so far, fall back to hardcoded names
      return names.length > 0 ? names : (config ? getSitios(barangayName) : []);
    }
    return config ? getSitios(barangayName) : [];
  })();

  const sitiosWithAll = ['All Areas', ...sitios];

  // ── center ─────────────────────────────────────────────────────────────────
  // Prefer the Firebase hall pin, then hardcoded center
  const center = (() => {
    if (hasCustomLandmarks) {
      const hall = firebaseLandmarks.find(lm => lm.type === 'hall' && lm.lat && lm.lng);
      if (hall) return { lat: hall.lat, lng: hall.lng };
    }
    return config?.center || { lat: 10.3157, lng: 123.8910 };
  })();

  // ── mapBounds ──────────────────────────────────────────────────────────────
  const mapBounds = (() => {
    if (hasCustomLandmarks && gpsPoints.length > 0) {
      const lats = gpsPoints.map(p => p.lat);
      const lngs = gpsPoints.map(p => p.lng);
      const pad  = 0.003;
      return {
        latMin: Math.min(...lats) - pad,
        latMax: Math.max(...lats) + pad,
        lngMin: Math.min(...lngs) - pad,
        lngMax: Math.max(...lngs) + pad,
      };
    }
    return config ? getMapBounds(barangayName) : {
      latMin: 10.29, latMax: 10.36, lngMin: 123.88, lngMax: 123.92,
    };
  })();

  // ── selectBarangay ─────────────────────────────────────────────────────────
  const selectBarangay = useCallback(async (name) => {
    try {
      await setDoc(
        doc(db, SETTINGS_COL, SETTINGS_DOC),
        { barangayName: name, updatedAt: serverTimestamp() },
        { merge: true }
      );
      localStorage.setItem('active_barangay', name);
    } catch (e) {
      console.error('selectBarangay:', e);
    }
  }, []);

  return {
    barangayName,           // e.g. 'Apas'
    config,                 // full CEBU_BARANGAYS[name] object
    sitios,                 // name list for dropdowns — Firebase first, then hardcoded
    sitiosWithAll,          // ['All Areas', ...sitios]
    gpsPoints,              // map pins — Firebase first, then hardcoded
    mapBounds,              // bounding box for the map canvas
    center,                 // {lat, lng} — prefers Firebase hall pin
    loading,
    hasCustomLandmarks,     // true if officials have set at least 1 landmark
    selectBarangay,
    allBarangays: CEBU_BARANGAY_NAMES,
  };
};

export default useBarangayConfig;