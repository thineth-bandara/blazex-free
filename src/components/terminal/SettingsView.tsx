'use client';

import React from 'react';
import { ResolvedGpuTier } from '@/hooks/useGpuTier';
import { GpuTierMode, UserPreferences } from '@/lib/types/user';
import { GlassSurface } from '../ui/GlassSurface';

interface SettingsViewProps {
  tier: ResolvedGpuTier;
  detectedTier: ResolvedGpuTier;
  fps: number;
  preferences: UserPreferences;
  userEmail: string | null;
  onUpdatePreferences: (next: UserPreferences) => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

export function SettingsView({
  tier,
  detectedTier,
  fps,
  preferences,
  userEmail,
  onUpdatePreferences,
  onOpenAuth,
  onSignOut,
}: SettingsViewProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <GlassSurface tier={tier} className="p-5 space-y-4">
        <h3 className="text-sm font-semibold text-slate-100">Adaptive Liquid Glass & GPU Tier</h3>
        <p className="text-xs text-slate-400">
          Auto-detected hardware tier: <strong className="text-slate-200">{detectedTier.toUpperCase()}</strong> ({fps} FPS probe).
        </p>
        <div className="grid grid-cols-3 gap-2">
          {(['auto', 'glass', 'solid'] as GpuTierMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => onUpdatePreferences({ ...preferences, gpuTier: mode })}
              className={`rounded-lg border px-3 py-2 text-xs capitalize transition ${
                preferences.gpuTier === mode
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {mode === 'glass' ? 'Liquid Glass' : mode === 'solid' ? 'Lite Solid' : 'Auto'}
            </button>
          ))}
        </div>
      </GlassSurface>

      <GlassSurface tier={tier} className="p-5 space-y-4">
        <h3 className="text-sm font-semibold text-slate-100">Account & Firestore Sync</h3>
        {userEmail ? (
          <div className="space-y-3">
            <div className="text-xs text-slate-300">
              Signed in as <span className="font-medium text-emerald-300">{userEmail}</span>
            </div>
            <button
              onClick={onSignOut}
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-200 hover:bg-rose-500/20"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-xs text-slate-400">
              Sign in to sync watchlists, theory weights, alerts, and journaled setups to Firestore.
            </div>
            <button
              onClick={onOpenAuth}
              className="rounded-lg bg-sky-500 hover:bg-sky-400 px-4 py-2 text-xs font-medium text-slate-950"
            >
              Sign In / Create Account
            </button>
          </div>
        )}
      </GlassSurface>
    </div>
  );
}
