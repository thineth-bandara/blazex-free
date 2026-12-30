'use client';

import React from 'react';
import { Star, AlertTriangle } from 'lucide-react';
import { ResolvedGpuTier } from '@/hooks/useGpuTier';
import { ScanResult } from '@/lib/types/engine';
import { cn } from '@/lib/utils/cn';
import { formatCompactUsd, formatPct, formatPrice, formatRR } from '@/lib/utils/format';
import { GlassSurface } from '../ui/GlassSurface';
import { useTranslation } from '@/lib';

interface ScannerTableProps {
  tier: ResolvedGpuTier;
  results: ScanResult[];
  activeIndex: number;
  watchlist: string[];
  unlockedSymbols?: string[];
  loading?: boolean;
  onSelectRow: (result: ScanResult, index: number) => void;
  onToggleWatchlist: (symbol: string) => void;
  onRelaxFilters?: () => void;
}

function getGrade(score: number): { label: string; cls: string } {
  if (score >= 82) return { label: 'A+', cls: 'bg-[#26A69A]/20 text-[#26A69A] border-[#26A69A]/35' };
  if (score >= 72) return { label: 'A', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30' };
  if (score >= 60) return { label: 'B', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' };
  return { label: 'WATCH', cls: 'bg-white/5 text-slate-400 border-white/10' };
}

export function ScannerTable({
  tier,
  results,
  activeIndex,
  watchlist,
  unlockedSymbols = [],
  loading = false,
  onSelectRow,
  onToggleWatchlist,
  onRelaxFilters,
}: ScannerTableProps) {
  const { t } = useTranslation();

  if (loading && results.length === 0) {
    return (
      <GlassSurface tier={tier} className="p-4 space-y-2.5">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-10 rounded-lg bg-white/[0.04] animate-pulse" />
        ))}
      </GlassSurface>
    );
  }

  if (!loading && results.length === 0) {
    return (
      <GlassSurface tier={tier} className="p-10 text-center space-y-3">
        <div className="text-sm font-medium text-slate-200">{t('No setups match your current filters')}</div>
        <div className="text-xs text-slate-400">
          {t('Try lowering the minimum confluence score or clearing the symbol search.')}
        </div>
        {onRelaxFilters && (
          <button
            onClick={onRelaxFilters}
            className="rounded-lg bg-[#26A69A] hover:bg-[#2bbbad] px-4 py-1.5 text-xs font-semibold text-slate-950 transition"
          >
            {t('Relax Filters')}
          </button>
        )}
      </GlassSurface>
    );
  }
  return (
    <GlassSurface tier={tier} className="overflow-hidden">
      {/* Mobile Card List (< md) */}
      <div className="divide-y divide-white/[0.06] md:hidden tabular-nums">
        {results.map((r, idx) => {
          const isWatched = watchlist.includes(r.symbol);
          return (
            <div
              key={`mob-${r.market}-${r.symbol}`}
              onClick={() => onSelectRow(r, idx)}
              className="p-3.5 hover:bg-white/[0.04] active:bg-white/[0.06] cursor-pointer space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleWatchlist(r.symbol);
                    }}
                    aria-label="Toggle watchlist"
                  >
                    <Star
                      className={cn(
                        'w-4 h-4',
                        isWatched ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
                      )}
                    />
                  </button>
                  <span className="font-semibold text-sm text-slate-100">{r.symbol}</span>
                  <span className="rounded bg-white/8 px-1.5 py-0.5 text-[10px] text-slate-400">
                    {r.market === 'FUTURES' ? 'PERP' : 'SPOT'}
                  </span>
                </div>
                <span
                  className={cn(
                    'rounded px-2 py-0.5 text-[11px] font-medium',
                    r.bias === 'LONG'
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                      : r.bias === 'SHORT'
                      ? 'bg-rose-500/15 text-rose-300 border border-rose-500/25'
                      : 'bg-slate-500/15 text-slate-300 border border-slate-500/25'
                  )}
                >
                  {r.bias} · {r.confluenceScore}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-mono text-slate-200">${formatPrice(r.lastPrice)}</span>
                <span className={r.priceChange24h >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  {formatPct(r.priceChange24h)}
                </span>
                <span>Vol {formatCompactUsd(r.quoteVolume24h)}</span>
                <span>{formatRR(r.tradePlan.riskReward)}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table (>= md) */}
      <div className="hidden md:block overflow-x-auto max-h-[68vh] overflow-y-auto">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 z-10 border-b border-white/10 bg-[#16222B] text-[11px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="py-2.5 pl-3 pr-2 w-8"></th>
              <th className="py-2.5 px-3">{t('Pair')}</th>
              <th className="py-2.5 px-3 text-right">{t('Price')}</th>
              <th className="py-2.5 px-3 text-right">{t('24h %')}</th>
              <th className="py-2.5 px-3 text-right">{t('24h Vol')}</th>
              <th className="py-2.5 px-3">{t('Regime')}</th>
              <th className="py-2.5 px-3">{t('Bias')}</th>
              <th className="py-2.5 px-3 text-center">{t('Grade')}</th>
              <th className="py-2.5 px-3 text-right">{t('Confluence')}</th>
              <th className="py-2.5 px-3 text-right">{t('Agree')}</th>
              <th className="py-2.5 px-3 text-right">{t('R:R')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06] tabular-nums">
            {results.map((r, idx) => {
              const isWatched = watchlist.includes(r.symbol);
              const isActive = idx === activeIndex;
              const isUnlocked = unlockedSymbols.includes(r.symbol);
              return (
                <tr
                  key={`${r.market}-${r.symbol}`}
                  onClick={() => onSelectRow(r, idx)}
                  className={cn(
                    'cursor-pointer transition-colors',
                    isActive ? 'bg-sky-500/12' : 'hover:bg-white/[0.04]'
                  )}
                >
                  <td
                    className="py-2.5 pl-3 pr-2"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleWatchlist(r.symbol);
                    }}
                  >
                    <Star
                      className={cn(
                        'w-3.5 h-3.5 transition-colors',
                        isWatched
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-600 hover:text-slate-300'
                      )}
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-100">{r.symbol}</span>
                      <span className="rounded bg-white/8 px-1.5 py-0.5 text-[10px] text-slate-400">
                        {r.market === 'FUTURES' ? 'PERP' : 'SPOT'}
                      </span>
                      {r.tradePlan.htfLtfConflict && (
                        <span title={r.tradePlan.conflictWarning}>
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-200">
                    ${formatPrice(r.lastPrice)}
                  </td>
                  <td
                    className={cn(
                      'py-2.5 px-3 text-right font-mono',
                      r.priceChange24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    )}
                  >
                    {formatPct(r.priceChange24h)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-300">
                    {formatCompactUsd(r.quoteVolume24h)}
                  </td>
                  <td className="py-2.5 px-3 text-slate-400">
                    {r.regime.replace('_', ' ')}
                  </td>
                  <td className={cn('py-2.5 px-3', !isUnlocked && 'blur-sm select-none')}>
                    <span
                      className={cn(
                        'inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium border',
                        r.bias === 'LONG'
                          ? 'bg-[#26A69A]/15 text-[#26A69A] border-[#26A69A]/30'
                          : r.bias === 'SHORT'
                          ? 'bg-[#EF5350]/15 text-[#EF5350] border-[#EF5350]/30'
                          : 'bg-slate-500/15 text-slate-300 border-slate-500/25'
                      )}
                    >
                      {r.bias}
                    </span>
                  </td>
                  <td className={cn('py-2.5 px-3 text-center', !isUnlocked && 'blur-sm select-none')}>
                    {(() => {
                      const g = getGrade(r.confluenceScore);
                      return (
                        <span className={cn('inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold', g.cls)}>
                          {g.label}
                        </span>
                      );
                    })()}
                  </td>
                  <td className={cn('py-2.5 px-3 text-right', !isUnlocked && 'blur-sm select-none')}>
                    <div className="inline-flex items-center gap-2 justify-end">
                      <div className="w-12 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all',
                            r.confluenceScore >= 75
                              ? 'bg-emerald-400'
                              : r.confluenceScore >= 60
                              ? 'bg-sky-400'
                              : 'bg-slate-500'
                          )}
                          style={{ width: `${r.confluenceScore}%` }}
                        />
                      </div>
                      <span
                        className={cn(
                          'font-semibold w-6 text-right',
                          r.confluenceScore >= 75
                            ? 'text-emerald-300'
                            : r.confluenceScore >= 60
                            ? 'text-sky-300'
                            : 'text-slate-400'
                        )}
                      >
                        {r.confluenceScore}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-300">
                    {Math.round(r.agreementRatio * 100)}%
                  </td>
                  <td className={cn('py-2.5 px-3 text-right text-slate-300', !isUnlocked && 'blur-sm select-none')}>
                    {formatRR(r.tradePlan.riskReward)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </GlassSurface>
  );
}