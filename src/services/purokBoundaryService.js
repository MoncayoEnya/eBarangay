// src/services/purokBoundaryService.js
// Saves and loads purok polygon boundaries from Firestore.
// Each boundary is an array of {lat, lng} points forming a closed polygon.

import { doc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

const BOUNDARIES_DOC = 'purok_boundaries';
const SETTINGS_COL   = 'settings';

/**
 * Save all purok boundaries to Firestore.
 * @param {Array} boundaries - Array of { id, name, color, polygon: [{lat,lng}] }
 */
export const savePurokBoundaries = async (boundaries) => {
  try {
    await setDoc(
      doc(db, SETTINGS_COL, BOUNDARIES_DOC),
      { list: boundaries, updatedAt: serverTimestamp() },
      { merge: true }
    );
    return { success: true };
  } catch (e) {
    console.error('savePurokBoundaries:', e);
    return { success: false, error: e.message };
  }
};

/**
 * Subscribe to purok boundaries in real-time.
 * @param {Function} callback - called with boundaries array
 * @returns unsubscribe function
 */
export const subscribePurokBoundaries = (callback) => {
  const ref = doc(db, SETTINGS_COL, BOUNDARIES_DOC);
  return onSnapshot(ref, (snap) => {
    callback(snap.exists() ? (snap.data().list || []) : []);
  }, () => callback([]));
};

/**
 * Point-in-polygon test using ray casting algorithm.
 * @param {number} lat
 * @param {number} lng
 * @param {Array}  polygon - array of {lat, lng}
 * @returns {boolean}
 */
export const pointInPolygon = (lat, lng, polygon) => {
  if (!polygon || polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lat, yi = polygon[i].lng;
    const xj = polygon[j].lat, yj = polygon[j].lng;
    const intersect = ((yi > lng) !== (yj > lng)) &&
      (lat < (xj - xi) * (lng - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
};

/**
 * Given coordinates, find which purok boundary contains that point.
 * @param {number} lat
 * @param {number} lng
 * @param {Array}  boundaries
 * @returns {string|null} purok name or null if not found
 */
export const detectPurok = (lat, lng, boundaries) => {
  if (!lat || !lng || !boundaries?.length) return null;
  const found = boundaries.find(b => pointInPolygon(lat, lng, b.polygon));
  return found ? found.name : null;
};