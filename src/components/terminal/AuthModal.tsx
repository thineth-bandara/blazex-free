'use client';

import React from 'react';
import { useTranslation } from '@/lib';
import { GlassSurface } from '../ui/GlassSurface';
import { cn } from '@/lib/utils/cn';
import { AlertTriangle } from 'lucide-react';

interface AuthModalProps {
  open: boolean;
  tier: any;
  onClose: () => void;
}

export function AuthModal({ open, tier, onClose }: AuthModalProps) {
  const { t } = useTranslation();

  if (!open) return null;

  return (
    <GlassSurface tier={tier} elevated className="w-full max-w-md p-8 space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-100">{t('Sign In to Terminal')}</h2>
        <p className="text-slate-400 mb-6">{t('Create Terminal Account')}</p>
        
        <div className="space-y-4">
          {/* Sign In Form */}
          <GlassSurface className="p-4 space-y-3">
            <div>
              <label className="block text-sm text-slate-300 mb-2">
                {t('Email')}
              </label>
              <input
                type="email"
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-2">
                {t('Password')}
              </label>
              <input
                type="password"
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                required
              />
            </div>
          </GlassSurface>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-xs text-slate-300 hover:bg-white/10 transition"
            >
              {t('Back to Sign In')}
            </button>
            <button
              className="flex-1 rounded-lg bg-sky-500 hover:bg-sky-400 px-4 py-2 text-xs font-medium text-slate-950 transition"
            >
              {t('Sign In')}
            </button>
          </div>
        </div>

        {/* Account Creation */}
        <div className="mt-6 pt-6 border-t border-white/10 text-xs text-slate-400">
          <p>{t('Need an account? Sign up')}</p>
          <button className="underline underline-offset-2 hover:text-sky-300 transition">
            {t('Sign up')}
          </button>
        </div>

        {/* Password Reset */}
        <div className="mt-4 text-right">
          <button onClick={() => window.location.reload()}
            className="text-sm text-slate-300 underline underline-offset-2 hover:text-emerald-300 transition"
          >
            {t('Forgot password?')}
          </button>
        </div>
      </div>

      <button
        onClick={onClose}
        className="absolute top-4 right-4 rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 transition"
        aria-label="Close modal"
      >
        <AlertTriangle className="w-4 h-4" />
      </button>
    </GlassSurface>
  );
}