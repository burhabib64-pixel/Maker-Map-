import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { auth, googleProvider, upsertUserProfile } from '../lib/firebase.js';
import { authApi } from './authApi.js';

const AuthContext = createContext(null);

const OPTIONAL_AUTH_FALLBACK = Object.freeze({
  user: null,
  status: 'guest',
  authModalOpen: false,
  authModalReason: '',
  openAuthModal: () => {},
  closeAuthModal: () => {},
  requireAuth: (action) => action?.(),
  signInWithGoogle: async () => null,
  logout: async () => {},
});

function mapFirebaseUser(fbUser) {
  if (!fbUser) return null;
  const fallbackName = fbUser.email ? fbUser.email.split('@')[0] : 'User';
  return {
    id: fbUser.uid,
    uid: fbUser.uid,
    email: fbUser.email || '',
    username: fbUser.displayName || fallbackName,
    displayName: fbUser.displayName || fallbackName,
    photoURL: fbUser.photoURL || '',
    emailVerified: Boolean(fbUser.emailVerified),
    provider: 'google',
    role: 'user',
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState('');
  const pendingActionRef = useRef(null);
  const userRef = useRef(null);
  userRef.current = user;

  const flushPendingAction = useCallback(() => {
    const action = pendingActionRef.current;
    pendingActionRef.current = null;
    if (typeof action === 'function') {
      try { action(); } catch (error) { console.error(error); }
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (fbUser) => {
        if (fbUser) {
          const mapped = mapFirebaseUser(fbUser);
          setUser(mapped);
          userRef.current = mapped;
          setStatus('authenticated');
        } else {
          setUser(null);
          userRef.current = null;
          setStatus('guest');
        }
      },
      () => {
        setUser(null);
        userRef.current = null;
        setStatus('guest');
      },
    );
    return () => unsubscribe();
  }, []);

  const refresh = useCallback(async ({ signal } = {}) => {
    if (auth.currentUser) {
      const mapped = mapFirebaseUser(auth.currentUser);
      setUser(mapped);
      userRef.current = mapped;
      setStatus('authenticated');
      return mapped;
    }
    try {
      const result = await authApi.session({ signal });
      if (result.user) {
        setUser(result.user);
        userRef.current = result.user;
        setStatus('authenticated');
        return result.user;
      }
    } catch (error) {
      if (error?.name === 'AbortError') return null;
    }
    setUser(null);
    userRef.current = null;
    setStatus('guest');
    return null;
  }, []);

  useEffect(() => {
    const onBackendChanged = () => {
      if (!auth.currentUser) {
        setUser(null);
        userRef.current = null;
        setStatus('loading');
        refresh();
      }
    };
    window.addEventListener('terrain-backend:changed', onBackendChanged);
    return () => window.removeEventListener('terrain-backend:changed', onBackendChanged);
  }, [refresh]);

  const openAuthModal = useCallback((reason = '', pendingAction = null) => {
    setAuthModalReason(typeof reason === 'string' ? reason : '');
    pendingActionRef.current = typeof pendingAction === 'function' ? pendingAction : null;
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    pendingActionRef.current = null;
    setAuthModalOpen(false);
    setAuthModalReason('');
  }, []);

  const requireAuth = useCallback((action, reason = 'Sign in with your Gmail account to unlock downloads, exports, and sharing.') => {
    if (userRef.current || auth.currentUser) {
      return typeof action === 'function' ? action() : undefined;
    }
    openAuthModal(reason, action);
    return undefined;
  }, [openAuthModal]);

  const signInWithGoogle = useCallback(async () => {
    const credential = await signInWithPopup(auth, googleProvider);
    const mapped = mapFirebaseUser(credential.user);
    setUser(mapped);
    userRef.current = mapped;
    setStatus('authenticated');
    setAuthModalOpen(false);
    setAuthModalReason('');
    upsertUserProfile(credential.user).catch(() => {});
    flushPendingAction();
    return mapped;
  }, [flushPendingAction]);

  const login = useCallback(async (credentials) => {
    const result = await authApi.login(credentials);
    setUser(result.user);
    userRef.current = result.user;
    setStatus('authenticated');
    setAuthModalOpen(false);
    flushPendingAction();
    return result.user;
  }, [flushPendingAction]);

  const register = useCallback(async (details) => {
    const result = await authApi.register(details);
    setUser(result.user);
    userRef.current = result.user;
    setStatus('authenticated');
    setAuthModalOpen(false);
    flushPendingAction();
    return result.user;
  }, [flushPendingAction]);

  const logout = useCallback(async () => {
    try {
      await firebaseSignOut(auth);
    } catch {
      // Ignore Firebase sign-out errors if no Firebase session exists.
    }
    try {
      await authApi.logout();
    } catch {
      // Optional backend may not be running in web preview.
    } finally {
      pendingActionRef.current = null;
      setUser(null);
      userRef.current = null;
      setStatus('guest');
    }
  }, []);

  const updateProfile = useCallback(async (details) => {
    const result = await authApi.updateProfile(details);
    setUser(result.user);
    userRef.current = result.user;
    return result.user;
  }, []);

  const updateAvatar = useCallback(async (dataUrl) => {
    const result = await authApi.updateAvatar(dataUrl);
    setUser(result.user);
    userRef.current = result.user;
    return result.user;
  }, []);

  const removeAvatar = useCallback(async () => {
    const result = await authApi.removeAvatar();
    setUser(result.user);
    userRef.current = result.user;
    return result.user;
  }, []);

  const changePassword = useCallback((details) => authApi.changePassword(details), []);

  const value = useMemo(
    () => ({
      user,
      status,
      authModalOpen,
      authModalReason,
      openAuthModal,
      closeAuthModal,
      requireAuth,
      signInWithGoogle,
      login,
      register,
      logout,
      refresh,
      updateProfile,
      updateAvatar,
      removeAvatar,
      changePassword,
    }),
    [
      user,
      status,
      authModalOpen,
      authModalReason,
      openAuthModal,
      closeAuthModal,
      requireAuth,
      signInWithGoogle,
      login,
      register,
      logout,
      refresh,
      updateProfile,
      updateAvatar,
      removeAvatar,
      changePassword,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

export function useOptionalAuth() {
  return useContext(AuthContext) ?? OPTIONAL_AUTH_FALLBACK;
}

