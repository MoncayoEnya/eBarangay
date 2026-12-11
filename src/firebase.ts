// Firebase setup — uses the SAME Firebase project as the admin web app,
// so requests and reports from residents show up on the officials' dashboard.
import { initializeApp, getApps, getApp } from 'firebase/app';
// getReactNativePersistence exists at runtime under Metro's react-native condition; its types don't ship for it.
// @ts-ignore
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyDUDr068DM8ZCAA_Q2gdaYLq-y1nXYJlW4",
  authDomain: "e-barangay-74d9a.firebaseapp.com",
  projectId: "e-barangay-74d9a",
  storageBucket: "e-barangay-74d9a.firebasestorage.app",
  messagingSenderId: "230354900072",
  appId: "1:230354900072:web:98e2040bbd7426699197dd",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Keep residents signed in between app launches.
export const auth = (() => {
  try {
    return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch {
    return getAuth(app); // already initialised (fast refresh)
  }
})();
export const db = getFirestore(app);
