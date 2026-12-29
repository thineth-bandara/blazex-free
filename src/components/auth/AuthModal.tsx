'use client';

import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { X, ShieldCheck, AlertCircle } from 'lucide-react';
import { ResolvedGpuTier } from '@/hooks/useGpuTier';
import { auth, googleProvider, isFirebaseConfigured } from '@/lib/firebase/client';
import { GlassSurface } from '../ui/GlassSurface';

interface AuthModalProps {
  open: boolean;
  tier: ResolvedGpuTier;
  onClose: () => void;
}

export function AuthModal({ open, tier, onClose }: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!isFirebaseConfigured || !auth) {
      setError('Firebase is not configured in .env.local. Running in local terminal mode.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'signin') {
        await signInWithEmailAndPassword(auth, email, password);
        onClose();
      } else if (mode === 'signup') {
        await createUserWithEmailAndPassword(auth, email, password);
        onClose();
      } else {
        await sendPasswordResetEmail(auth, email);
        setInfo('Password reset email sent. Check your inbox.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setError('Firebase is not configured in .env.local.');
      return;
    }
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <GlassSurface tier={tier} elevated className="w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-semibold text-slate-100">
              {mode === 'signin'
                ? 'Sign In to Terminal'
                : mode === 'signup'
                ? 'Create Terminal Account'
                : 'Reset Password'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/5"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isFirebaseConfigured && (
          <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
            Firebase env vars not detected. Copy <code>.env.example</code> to{' '}
            <code>.env.local</code> to enable cloud sync.
          </div>
        )}

        {error && (
          <div className="mb-3 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div className="mb-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-200">
            {info}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              placeholder="trader@domain.com"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label className="block text-xs text-slate-400 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                placeholder="••••••••"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 py-2 text-sm font-medium text-slate-950 transition"
          >
            {loading
              ? 'Processing...'
              : mode === 'signin'
              ? 'Sign In'
              : mode === 'signup'
              ? 'Create Account'
              : 'Send Reset Link'}
          </button>
        </form>

        {mode !== 'reset' && (
          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading}
            className="mt-3 w-full rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 py-2 text-sm text-slate-200 transition"
          >
            Continue with Google
          </button>
        )}

        <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
          {mode === 'signin' ? (
            <>
              <button onClick={() => setMode('signup')} className="hover:text-slate-200">
                Need an account? Sign up
              </button>
              <button onClick={() => setMode('reset')} className="hover:text-slate-200">
                Forgot password?
              </button>
            </>
          ) : (
            <button onClick={() => setMode('signin')} className="hover:text-slate-200">
              Back to Sign In
            </button>
          )}
        </div>
      </GlassSurface>
    </div>
  );
}
