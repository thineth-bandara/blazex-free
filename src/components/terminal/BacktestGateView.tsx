'use client';

import React from 'react';
import { ShieldCheck, ShieldAlert } from 'lucide-react';
import { ResolvedGpuTier } from '@/hooks/useGpuTier';
import { BacktestGateMetrics } from '@/lib/types/engine';
import { GlassSurface } from '../ui/GlassSurface';

interface BacktestGateViewProps {
  tier: ResolvedGpuTier;
  metrics: BacktestGateMetrics | null;
}

export function BacktestGateView({ tier, metrics }: BacktestGateViewProps) {
  if (!metrics) {
    return (
      <GlassSurface tier={tier} className="p-6 text-sm text-slate-400">
        Run a scan to evaluate walk-forward backtest gating on the top confluence setup.
      </GlassSurface>
    );
  }

  return (
    <div className="space-y-4">
      <GlassSurface tier={tier} className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              Walk-Forward Backtest Gate · {metrics.symbol} ({metrics.timeframe})
            </h3>
            <p className="text-xs text-slate-400">
              Out-of-sample rolling validation preventing multi-theory overfitting
            </p>
          </div>
          <div
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              metrics.walkForwardPassed
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
            }`}
          >
            {metrics.walkForwardPassed ? (
              <ShieldCheck className="w-4 h-4" />
            ) : (
              <ShieldAlert className="w-4 h-4" />
            )}
            {metrics.walkForwardPassed ? 'GATE PASSED' : 'GATE CAUTION'}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums text-xs">
          <div className="rounded-lg border border-white/8 bg-white/[0.03] p-3">
            <div className="text-slate-400">Signals</div>
            <div className="text-lg font-semibold text-slate-100">{metrics.totalSignals}</div>
          </div>
          <div className="rounded-lg border border-white/8 bg-white/[0.03] p-3">
            <div className="text-slate-400">Win Rate</div>
            <div className="text-lg font-semibold text-emerald-300">{metrics.winRate}%</div>
          </div>
          <div className="rounded-lg border border-white/8 bg-white/[0.03] p-3">
            <div className="text-slate-400">Profit Factor</div>
            <div className="text-lg font-semibold text-sky-300">{metrics.profitFactor}</div>
          </div>
          <div className="rounded-lg border border-white/8 bg-white/[0.03] p-3">
            <div className="text-slate-400">Expectancy</div>
            <div className="text-lg font-semibold text-slate-100">{metrics.expectancyR}R</div>
          </div>
          <div className="rounded-lg border border-white/8 bg-white/[0.03] p-3">
            <div className="text-slate-400">Max Drawdown</div>
            <div className="text-lg font-semibold text-rose-400">-{metrics.maxDrawdownR}R</div>
          </div>
        </div>
      </GlassSurface>
    </div>
  );
}
