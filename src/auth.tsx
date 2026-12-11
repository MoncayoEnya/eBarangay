import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import {
  createUserWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail,
  signInWithEmailAndPassword, signOut, User,
} from 'firebase/auth';
import { addDoc, collection, doc, getDoc, onSnapshot, runTransaction, serverTimestamp, setDoc, Timestamp, updateDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

export type Profile = {
  name: string; email: string; phone: string; address: string; purok: string;
  gender: string; birthDate: string; role: string; isActive?: boolean;
  firstName?: string; middleName?: string; lastName?: string; residentId?: string | null;
  photo?: string; // small profile photo (data URL)
  verified?: boolean;
};

// Creates the record the admin "Residents" page reads (collection: residents), same shape as
// the admin's addResident(). Links it to the login via users/{uid}.residentId. Safe to call twice.
async function ensureResidentRecord(uid: string, p: Profile, validIdPhoto = ''): Promise<string | null> {
  if (p.residentId) return p.residentId;
  try {
    const parts = (p.name || '').trim().split(/\s+/);
    const firstName = p.firstName ?? (parts[0] || '');
    const lastName = p.lastName ?? (parts.length > 1 ? parts[parts.length - 1] : '');
    const middleName = p.middleName ?? (parts.length > 2 ? parts.slice(1, -1).join(' ') : '');
    const bd = p.birthDate ? new Date(p.birthDate) : null;
    const validBd = bd && !isNaN(bd.getTime()) ? bd : null;
    const age = validBd ? Math.max(0, Math.floor((Date.now() - validBd.getTime()) / 31557600000)) : 0;

    const year = new Date().getFullYear();
    const counterRef = doc(db, 'counters', 'residents');
    const n = await runTransaction(db, async (tx) => {
      const snap = await tx.get(counterRef);
      const next = (snap.exists() ? snap.data()[`count_${year}`] || 0 : 0) + 1;
      tx.set(counterRef, { [`count_${year}`]: next }, { merge: true });
      return next;
    });

    const ref = await addDoc(collection(db, 'residents'), {
      residentNumber: `RES-${year}-${String(n).padStart(4, '0')}`,
      personalInfo: {
        firstName, middleName, lastName, suffix: '', nickname: '',
        birthDate: validBd ? Timestamp.fromDate(validBd) : null, age,
        gender: p.gender || '', civilStatus: '', nationality: 'Filipino', religion: '', bloodType: '',
      },
      contactInfo: { email: p.email || '', mobileNumber: p.phone || '', landlineNumber: '' },
      address: { purok: p.purok || '', block: '', lot: '', street: '', fullAddress: p.address || '', coordinates: { latitude: null, longitude: null } },
      household: { householdId: null, relationToHead: '', isHouseholdHead: false },
      statusFlags: { isVoter: false, voterIdNumber: '', isPWD: false, pwdIdNumber: '', isSeniorCitizen: age >= 60, seniorCitizenIdNumber: '', is4Ps: false, isIndigent: false, isOFW: false },
      employment: { status: 'Unemployed', occupation: '', employer: '', monthlyIncome: 0 },
      emergencyContact: { name: '', relationship: '', contactNumber: '' },
      documents: { profilePhoto: p.photo || '', validIdType: '', validIdNumber: '', validIdPhoto },
      userId: uid, source: 'resident-mobile', verified: false,
      systemInfo: { status: 'Active', createdAt: serverTimestamp(), updatedAt: serverTimestamp(), createdBy: uid, updatedBy: uid },
    });
    await updateDoc(doc(db, 'users', uid), { residentId: ref.id });
    return ref.id;
  } catch (e) {
    console.warn('Could not create resident record:', e);
    return null; // not fatal: login still works, retried next sign-in
  }
}

export type RegisterInput = Omit<Profile, 'role' | 'isActive' | 'email' | 'residentId'> & { email: string; password: string; validIdPhoto?: string };

type Ctx = {
  user: User | null; profile: Profile | null; loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateProfile: (patch: Partial<Pick<Profile, 'name' | 'phone' | 'address' | 'purok' | 'photo'>>) => Promise<void>;
};

const AuthContext = createContext<Ctx | null>(null);
export const useAuth = () => {
  const c = useContext(AuthContext);
  if (!c) throw new Error('useAuth must be used inside AuthProvider');
  return c;
};

const friendly = (e: any): string => {
  const map: Record<string, string> = {
    'auth/wrong-password': 'Incorrect password. Please try again.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/invalid-credential': 'Invalid email or password.',
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/network-request-failed': 'No internet connection. Please check your network.',
    'auth/user-disabled': 'This account has been deactivated. Please contact the barangay office.',
  };
  return map[e?.code] || e?.message || 'Something went wrong. Please try again.';
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const registering = useRef(false);

  const loadProfile = useCallback(async (u: User): Promise<Profile | null> => {
    const snap = await getDoc(doc(db, 'users', u.uid));
    return snap.exists() ? (snap.data() as Profile) : null;
  }, []);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      if (registering.current) return; // register() sets state itself
      try {
        if (!u) { setUser(null); setProfile(null); return; }
        const p = await loadProfile(u);
        // This app is for residents only — officials use the admin web portal.
        if (!p || p.role !== 'resident' || p.isActive === false) {
          await signOut(auth);
          setUser(null); setProfile(null);
          return;
        }
        const rid = await ensureResidentRecord(u.uid, p);
        setUser(u); setProfile(rid ? { ...p, residentId: rid } : p);
      } catch {
        setUser(null); setProfile(null);
      } finally {
        setLoading(false);
      }
    });
  }, [loadProfile]);

  // Keep the profile live: when an official verifies the resident, the phone updates by itself.
  useEffect(() => {
    if (!user) return;
    return onSnapshot(doc(db, 'users', user.uid), (snap) => {
      if (snap.exists()) setProfile((p) => (p ? { ...p, ...(snap.data() as Profile) } : p));
    }, () => {});
  }, [user?.uid]);

  const login: Ctx['login'] = async (email, password) => {
    let cred;
    try { cred = await signInWithEmailAndPassword(auth, email.trim(), password); }
    catch (e) { throw new Error(friendly(e)); }
    const p = await loadProfile(cred.user);
    if (!p) { await signOut(auth); throw new Error('Profile not found. Please register first.'); }
    if (p.role !== 'resident') {
      await signOut(auth);
      throw new Error('This app is for residents. Officials should use the admin web portal.');
    }
    if (p.isActive === false) {
      await signOut(auth);
      throw new Error('Your account is not active. Please contact the barangay office.');
    }
    const rid = await ensureResidentRecord(cred.user.uid, p);
    setUser(cred.user); setProfile(rid ? { ...p, residentId: rid } : p);
  };

  const register: Ctx['register'] = async (input) => {
    registering.current = true;
    try {
      const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
      // One account per person: same name + birth date can't register twice.
      const key = `${input.firstName}_${input.lastName}_${input.birthDate}`.toLowerCase().replace(/[^a-z0-9_-]/g, '');
      try {
        const idRef = doc(db, 'identities', key);
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(idRef);
          if (snap.exists() && snap.data().uid !== cred.user.uid) throw new Error('DUPLICATE');
          tx.set(idRef, { uid: cred.user.uid });
        });
      } catch (e: any) {
        await cred.user.delete().catch(() => {});
        if (e?.message === 'DUPLICATE') throw new Error('A resident with the same name and birth date is already registered. Please sign in, or contact the barangay office.');
        throw e;
      }
      const data = {
        email: input.email.trim(), role: 'resident', name: input.name.trim(),
        phone: input.phone.trim(), address: input.address.trim(), purok: input.purok,
        gender: input.gender, birthDate: input.birthDate.trim(), photo: input.photo || '',
        firstName: input.firstName?.trim() || '', middleName: input.middleName?.trim() || '', lastName: input.lastName?.trim() || '',
        isActive: true, verified: false, assignedModules: [], source: 'resident-mobile',
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'users', cred.user.uid), data);
      } catch (e) {
        await cred.user.delete().catch(() => {}); // don't leave an orphan auth account
        throw e;
      }
      const rid = await ensureResidentRecord(cred.user.uid, data as any, input.validIdPhoto || '');
      setUser(cred.user);
      setProfile({ ...(data as any), residentId: rid });
    } catch (e) {
      throw new Error(friendly(e));
    } finally {
      registering.current = false;
    }
  };

  const logout = async () => { await signOut(auth); setUser(null); setProfile(null); };
  const resetPassword = async (email: string) => {
    try { await sendPasswordResetEmail(auth, email.trim()); } catch (e) { throw new Error(friendly(e)); }
  };
  const updateProfile: Ctx['updateProfile'] = async (patch) => {
    if (!user) return;
    await updateDoc(doc(db, 'users', user.uid), { ...patch, updatedAt: serverTimestamp() });
    // keep the admin's resident record in step (best effort)
    if (profile?.residentId) {
      const m: Record<string, any> = { 'systemInfo.updatedAt': serverTimestamp() };
      if (patch.phone !== undefined) m['contactInfo.mobileNumber'] = patch.phone;
      if (patch.purok !== undefined) m['address.purok'] = patch.purok;
      if (patch.address !== undefined) m['address.fullAddress'] = patch.address;
      if (patch.photo !== undefined) m['documents.profilePhoto'] = patch.photo;
      updateDoc(doc(db, 'residents', profile.residentId), m).catch((e) => console.warn('resident sync failed', e));
    }
    setProfile((p) => (p ? { ...p, ...patch } : p));
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, register, logout, resetPassword, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}
