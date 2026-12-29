'use client';

import React from 'react';
import { ResolvedGpuTier } from '@/hooks/useGpuTier';
import { ScanResult } from '@/lib/types/engine';
import { ScannerTable } from './ScannerTable';
import { GlassSurface } from '../ui/GlassSurface';

interface WatchlistViewProps {
  tier: ResolvedGpuTier;
  results: ScanResult[];
  watchlist: string[];
  onSelectRow: (result: ScanResult, index: number) => void;
  onToggleWatchlist: (symbol: string) => void;
}

export function WatchlistView({
  tier,
  results,
  watchlist,
  onSelectRow,
  onToggleWatchlist,
}: WatchlistViewProps) {
  const watchedResults = results.filter((r) => watchlist.includes(r.symbol));

  if (watchedResults.length === 0) {
    return (
      <GlassSurface tier={tier} className="p-8 text-center text-sm text-slate-400">
        No watched pairs in the current scan. Click the star icon on any pair in the Scanner to add it.
      </GlassSurface>
    );
  }

  return (
    <ScannerTable
      tier={tier}
      results={watchedResults}
      activeIndex={-1}
      watchlist={watchlist}
      onSelectRow={onSelectRow}
      onToggleWatchlist={onToggleWatchlist}
    />
  );
}
