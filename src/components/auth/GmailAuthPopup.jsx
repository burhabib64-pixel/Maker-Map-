import React, { useEffect, useRef, useState } from 'react';
import { LoaderCircle, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext.jsx';
import { translateText, useLanguage } from '../../i18n/LanguageContext.jsx';
import { APP_NAME } from '../../constants/app.js';

function GoogleGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      <path fill="none" d="M0 0h48v48H0z" />
    </svg>
  );
}

export default function GmailAuthPopup() {
  useLanguage();
  const { authModalOpen, authModalReason, closeAuthModal, signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!authModalOpen) {
      setError('');
      setBusy(false);
      return undefined;
    }
    const timer = window.setTimeout(() => buttonRef.current?.focus(), 20);
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [authModalOpen, closeAuthModal]);

  if (!authModalOpen) return null;

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Sign-in was cancelled. Click below to try again.');
      } else if (code === 'auth/popup-blocked') {
        setError('Pop-up was blocked by your browser. Please allow pop-ups and try again.');
      } else {
        setError(err?.message || 'Could not sign in with Google right now.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="ui fixed inset-0 z-[12000] bg-black/45 backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={closeAuthModal}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="gmail-auth-popup-title"
        onMouseDown={(event) => event.stopPropagation()}
        className="fixed top-14 right-4 z-[12001] w-[calc(100vw-2rem)] max-w-[348px] rounded-xl border border-zinc-700/80 bg-zinc-950/95 p-5 text-zinc-100 shadow-2xl shadow-black/70 backdrop-blur-xl sm:top-16 sm:right-5"
      >
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label={translateText('Close sign-in popup')}
          className="absolute top-3.5 right-3.5 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <X size={15} aria-hidden="true" />
        </button>

        <div className="mb-3 flex items-center gap-2 pr-8 text-[11px] font-medium tracking-wider text-blue-400 uppercase">
          <ShieldCheck size={14} aria-hidden="true" />
          <span>{translateText(APP_NAME)}</span>
        </div>

        <h2 id="gmail-auth-popup-title" className="text-[16px] font-semibold tracking-tight text-white">
          {translateText('Sign up or sign in with Gmail')}
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-400">
          {translateText(authModalReason || 'Continue with your Google / Gmail account to unlock downloads, exports, and sharing.')}
        </p>

        {error && (
          <div role="alert" className="mt-3 rounded-lg border border-red-500/40 bg-red-950/50 px-3 py-2 text-[12px] text-red-200">
            {translateText(error)}
          </div>
        )}

        <button
          ref={buttonRef}
          type="button"
          disabled={busy}
          onClick={handleGoogleSignIn}
          className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-[13.5px] font-medium text-zinc-900 shadow-sm transition-colors hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-65"
        >
          {busy ? <LoaderCircle size={16} className="animate-spin text-zinc-700" aria-hidden="true" /> : <GoogleGlyph />}
          <span>{translateText(busy ? 'Connecting to Google…' : 'Continue with Google / Gmail')}</span>
        </button>

        <p className="mt-3 text-center text-[11px] leading-snug text-zinc-500">
          {translateText('Required before downloading, exporting, or sharing projects and plugins.')}
        </p>
      </section>
    </div>
  );
}
