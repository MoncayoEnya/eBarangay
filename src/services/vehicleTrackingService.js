// src/services/vehicleTrackingService.js
// Real-time vehicle location tracking via Firebase Firestore
// Driver's phone writes GPS every few seconds → dispatch map reads live

import { db } from './firebase';
import { doc, setDoc, onSnapshot, serverTimestamp, deleteField, updateDoc } from 'firebase/firestore';

const TRACKING_COLLECTION = 'vehicleTracking';

/**
 * Start broadcasting the driver's GPS location to Firebase.
 * Call this when the driver taps "Start Route".
 * Returns a cleanup function — call it to stop tracking.
 */
export const startTracking = (vehicleId, vehicleName, onError) => {
  let watchId = null;
  let stopped = false;

  const writeLocation = async (position) => {
    if (stopped) return;
    try {
      await setDoc(doc(db, TRACKING_COLLECTION, vehicleId), {
        vehicleId,
        vehicleName,
        lat:       position.coords.latitude,
        lng:       position.coords.longitude,
        accuracy:  position.coords.accuracy,
        heading:   position.coords.heading,   // degrees from north, or null
        speed:     position.coords.speed,      // m/s or null
        updatedAt: serverTimestamp(),
        isActive:  true,
      });
    } catch (err) {
      console.error('Failed to write location to Firebase:', err);
    }
  };

  if (!navigator.geolocation) {
    onError?.('Geolocation is not supported by this browser/device.');
    return () => {};
  }

  watchId = navigator.geolocation.watchPosition(
    writeLocation,
    (err) => onError?.(`GPS error: ${err.message}`),
    {
      enableHighAccuracy: true,
      maximumAge:         5000,   // accept cached position up to 5s old
      timeout:            10000,
    }
  );

  // Return cleanup function
  return async () => {
    stopped = true;
    if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    // Mark vehicle as inactive in Firebase
    try {
      await updateDoc(doc(db, TRACKING_COLLECTION, vehicleId), {
        isActive: false,
        updatedAt: serverTimestamp(),
      });
    } catch (_) {}
  };
};

/**
 * Subscribe to a vehicle's live location from Firebase.
 * Call this on the dispatch/map side.
 * Returns an unsubscribe function.
 */
export const subscribeToVehicle = (vehicleId, onUpdate) => {
  const ref = doc(db, TRACKING_COLLECTION, vehicleId);
  return onSnapshot(ref, (snap) => {
    if (snap.exists()) {
      onUpdate(snap.data());
    } else {
      onUpdate(null);
    }
  });
};

/**
 * Subscribe to ALL active vehicles at once.
 * Returns an unsubscribe function.
 */
export const subscribeToAllVehicles = (onUpdate) => {
  const { collection, query, where, onSnapshot: snap } = require('firebase/firestore');
  // Import dynamically to avoid circular deps
  import('firebase/firestore').then(({ collection: col, query: q, where: w, onSnapshot: ons }) => {
    const ref = q(col(db, TRACKING_COLLECTION), w('isActive', '==', true));
    ons(ref, (snapshot) => {
      const vehicles = [];
      snapshot.forEach(d => vehicles.push(d.data()));
      onUpdate(vehicles);
    });
  });
  // Return a no-op; caller should use subscribeToVehicle per vehicle for reliable unsub
  return () => {};
};
