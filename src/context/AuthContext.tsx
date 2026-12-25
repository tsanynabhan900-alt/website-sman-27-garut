import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, BOOTSTRAP_ADMIN_EMAIL, db, googleProvider } from '../lib/firebase';
import type { UserProfile, UserRole } from '../types/school';

export interface NisnSession {
  nisn: string;
  nama: string;
  kelas: string;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  nisnSession: NisnSession | null;
  activeRole: UserRole;
  authReady: boolean;
  isActualAdmin: boolean;
  signInGoogle: () => Promise<UserProfile>;
  signInEmail: (email: string, password: string) => Promise<UserProfile>;
  registerEmail: (nama: string, email: string, password: string, preferredRole?: UserRole) => Promise<UserProfile>;
  signInNISN: (session: NisnSession) => void;
  logout: () => Promise<void>;
  setPreviewRole: (role: UserRole) => void;
  updateLocalRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const NISN_STORAGE_KEY = 'sman27_nisn_session';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [nisnSession, setNisnSession] = useState<NisnSession | null>(() => {
    try {
      const saved = localStorage.getItem(NISN_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as NisnSession) : null;
    } catch {
      return null;
    }
  });
  const [previewRole, setPreviewRoleState] = useState<UserRole | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const ensureProfile = async (fbUser: User, fallbackName?: string): Promise<UserProfile> => {
    const isBootstrap = fbUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
    const userRef = doc(db, 'users', fbUser.uid);

    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        if (isBootstrap && data.role !== 'ADMIN') {
          const updated: UserProfile = { ...data, role: 'ADMIN', updatedAt: new Date().toISOString() };
          await setDoc(userRef, updated, { merge: true });
          return updated;
        }
        return data;
      }
      const newProfile: UserProfile = {
        uid: fbUser.uid,
        nama: fallbackName || fbUser.displayName || fbUser.email?.split('@')[0] || 'Pengguna SMAN 27',
        email: fbUser.email || '',
        role: isBootstrap ? 'ADMIN' : 'SISWA',
        kelas: isBootstrap ? 'XI IPA 1' : 'XI IPA 1',
        fotoUrl: fbUser.photoURL || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await setDoc(userRef, newProfile);
      return newProfile;
    } catch {
      return {
        uid: fbUser.uid,
        nama: fallbackName || fbUser.displayName || fbUser.email?.split('@')[0] || 'Pengguna SMAN 27',
        email: fbUser.email || '',
        role: isBootstrap ? 'ADMIN' : 'SISWA',
        kelas: 'XI IPA 1',
        fotoUrl: fbUser.photoURL || '',
      };
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (fbUser) {
        const loaded = await ensureProfile(fbUser);
        setProfile(loaded);
      } else {
        setProfile(null);
        setPreviewRoleState(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const signInGoogle = async () => {
    setNisnSession(null);
    localStorage.removeItem(NISN_STORAGE_KEY);
    const cred = await signInWithPopup(auth, googleProvider);
    const loaded = await ensureProfile(cred.user);
    setProfile(loaded);
    return loaded;
  };

  const signInEmail = async (email: string, password: string) => {
    setNisnSession(null);
    localStorage.removeItem(NISN_STORAGE_KEY);
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const loaded = await ensureProfile(cred.user);
    setProfile(loaded);
    return loaded;
  };

  const registerEmail = async (nama: string, email: string, password: string, preferredRole: UserRole = 'SISWA') => {
    setNisnSession(null);
    localStorage.removeItem(NISN_STORAGE_KEY);
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: nama });
    const loaded = await ensureProfile(cred.user, nama);
    const safeRole: UserRole =
      email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()
        ? 'ADMIN'
        : preferredRole === 'ORANG_TUA'
        ? 'ORANG_TUA'
        : 'SISWA';
    const nextProfile: UserProfile = { ...loaded, nama, role: safeRole };
    try {
      await setDoc(doc(db, 'users', cred.user.uid), nextProfile, { merge: true });
    } catch {
      // Keep local fallback safe
    }
    setProfile(nextProfile);
    return nextProfile;
  };

  const signInNISN = (session: NisnSession) => {
    setNisnSession(session);
    localStorage.setItem(NISN_STORAGE_KEY, JSON.stringify(session));
    setProfile({
      uid: `nisn_${session.nisn}`,
      nama: session.nama,
      email: `${session.nisn}@siswa.sman27garut.sch.id`,
      role: 'SISWA',
      kelas: session.kelas,
      nisn: session.nisn,
    });
    setPreviewRoleState('SISWA');
  };

  const logout = async () => {
    setNisnSession(null);
    localStorage.removeItem(NISN_STORAGE_KEY);
    if (user) {
      await signOut(auth);
    }
    setUser(null);
    setProfile(null);
    setPreviewRoleState(null);
  };

  const isActualAdmin =
    !nisnSession &&
    (profile?.role === 'ADMIN' ||
      user?.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase());

  const activeRole: UserRole = nisnSession
    ? 'SISWA'
    : previewRole || profile?.role || 'SISWA';

  const setPreviewRole = (role: UserRole) => {
    setPreviewRoleState(role);
  };

  const updateLocalRole = (role: UserRole) => {
    setPreviewRoleState(role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        nisnSession,
        activeRole,
        authReady,
        isActualAdmin,
        signInGoogle,
        signInEmail,
        registerEmail,
        signInNISN,
        logout,
        setPreviewRole,
        updateLocalRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return ctx;
}
