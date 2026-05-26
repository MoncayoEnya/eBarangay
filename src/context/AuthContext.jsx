// src/context/AuthContext.jsx
import React, { createContext, useState, useEffect, useContext } from 'react';
import { 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  createUserWithEmailAndPassword 
} from 'firebase/auth';
import { auth, db } from '../services/firebase';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';

export const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

// ── FIX B-002: Map Firebase error codes to user-friendly messages ──────────
const friendlyAuthError = (error) => {
  const map = {
    'auth/wrong-password':        'Incorrect password. Please try again.',
    'auth/user-not-found':        'No account found with this email.',
    'auth/invalid-credential':    'Invalid email or password.',
    'auth/email-already-in-use':  'An account with this email already exists.',
    'auth/weak-password':         'Password must be at least 6 characters.',
    'auth/invalid-email':         'Please enter a valid email address.',
    'auth/too-many-requests':     'Too many attempts. Please wait a moment and try again.',
    'auth/user-disabled':         'Your account has been deactivated. Please contact the administrator.',
    'auth/network-request-failed':'Network error. Please check your connection.',
  };
  return map[error.code] || error.message;
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading]         = useState(true);

  // ── FIX B-001: Use a flag to suppress the onAuthStateChanged listener
  // while signup is in progress, preventing a race between createUser and signOut.
  const [signingUp, setSigningUp] = useState(false);

  const signup = async (email, password, userData = {}) => {
    setSigningUp(true); // block the auth state listener
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);

      const userDocData = {
        email,
        role:            userData.role            || 'staff',
        name:            userData.name            || '',
        phone:           userData.phone           || '',
        address:         userData.address         || '',
        isActive:        (userData.role || 'staff') === 'chairman' ? true : false,
        assignedModules: userData.assignedModules || [],
        createdAt:       serverTimestamp(),
        updatedAt:       serverTimestamp()
      };

      await setDoc(doc(db, 'users', result.user.uid), userDocData);
      await signOut(auth); // sign out the newly created account
      return result;
    } catch (error) {
      // Clean up the auth user if Firestore write failed
      if (auth.currentUser) {
        try { await auth.currentUser.delete(); } catch (_) {}
      }
      throw error; // preserve .code so Signup.jsx error map works
    } finally {
      setSigningUp(false); // re-enable the auth state listener
    }
  };

  const login = async (email, password) => {
    try {
      const result   = await signInWithEmailAndPassword(auth, email, password);
      const userDoc  = await getDoc(doc(db, 'users', result.user.uid));

      if (!userDoc.exists()) {
        await signOut(auth);
        throw new Error('User profile not found. Please contact support.');
      }

      const userData = userDoc.data();
      if (userData.isActive === false) {
        await signOut(auth);
        throw new Error('Your account is not yet activated. Please ask the Administrator to activate your account in Settings → User Management.');
      }

      return result;
    } catch (error) {
      // Re-throw with friendly message (preserves already-friendly messages above)
      throw new Error(error.message.startsWith('User profile') || error.message.startsWith('Your account')
        ? error.message
        : friendlyAuthError(error));
    }
  };

  const logout = () => signOut(auth);

  const getUserProfile = async (uid) => {
    try {
      const docRef = doc(db, 'users', uid);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) return docSnap.data();

      const defaultProfile = {
        email:           auth.currentUser?.email || '',
        role:            'staff',
        name:            '',
        phone:           '',
        address:         '',
        isActive:        false,
        assignedModules: [],
        createdAt:       serverTimestamp(),
        updatedAt:       serverTimestamp()
      };
      await setDoc(doc(db, 'users', uid), defaultProfile);
      return defaultProfile;
    } catch (error) {
      console.error('Error getting user profile:', error);
      return null;
    }
  };

  const updateUserRole = async (userId, newRole, assignedModules = []) => {
    try {
      await setDoc(doc(db, 'users', userId), {
        role: newRole,
        assignedModules,
        updatedAt: serverTimestamp()
      }, { merge: true });
      return true;
    } catch (error) {
      console.error('Error updating user role:', error);
      throw error;
    }
  };

  // FIX B-009: safe optional-chain on currentUser
  const isChairman = () => currentUser?.profile?.role === 'chairman';

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      // FIX B-001: skip the listener while signup flow is running
      if (signingUp) return;

      if (user) {
        try {
          const profile = await getUserProfile(user.uid);
          if (profile) {
            setCurrentUser({ ...user, profile, uid: user.uid, email: user.email });
          } else {
            setCurrentUser(null);
          }
        } catch (error) {
          console.error('Error in auth state listener:', error);
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, [signingUp]);

  const value = {
    currentUser,
    signup,
    login,
    logout,
    getUserProfile,
    updateUserRole,
    isChairman,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};