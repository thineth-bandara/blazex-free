'use client';

import React, { useMemo, useState } from 'react';
import { Search, ArrowRight, X } from 'lucide-react';
import { ResolvedGpuTier } from '@/hooks/useGpuTier';
import { ScanResult } from '@/lib/types/engine';
import { GlassSurface } from '../ui/GlassSurface';

interface CommandPaletteProps {
  open: boolean;
  tier: ResolvedGpuTier;
  results: ScanResult[];
  onClose: () => void;
  onSelectSymbol: (res: ScanResult) => void;
  onNavigateView: (view: 'scanner' | 'matrix' | 'backtest' | 'watchlist' | 'settings') => void;
}

export function CommandPalette({
  open,
  tier,
  results,
  onClose,
  onSelectSymbol,
  onNavigateView,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!q) return results.slice(0, 8);
    return results.filter((r) => r.symbol.includes(q) || r.baseAsset.includes(q)).slice(0, 10);
  }, [query, results]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 pt-20 p-4">
      <GlassSurface tier={tier} elevated className="w-full max-w-xl overflow-hidden">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to symbol (e.g. BTCUSDT, SOL) or view..."
            className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          <div className="px-2 py-1 text-[11px] uppercase tracking-wider text-slate-500">
            Views
          </div>
          <div className="grid grid-cols-5 gap-1 px-1 pb-2">
            {(['scanner', 'matrix', 'backtest', 'watchlist', 'settings'] as const).map((v) => (
              <button
                key={v}
                onClick={() => {
                  onNavigateView(v);
                  onClose();
                }}
                className="rounded-md border border-white/8 bg-white/4 px-2 py-1.5 text-xs capitalize text-slate-300 hover:bg-white/10"
              >
                {v}
              </button>
            ))}
          </div>

          <div className="px-2 py-1 text-[11px] uppercase tracking-wider text-slate-500">
            Scanned Pairs
          </div>
          {filtered.map((item) => (
            <button
              key={`${item.market}-${item.symbol}`}
              onClick={() => {
                onSelectSymbol(item);
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-white/8 transition"
            >
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-100">{item.symbol}</span>
                <span className="rounded bg-white/8 px-1.5 py-0.5 text-[10px] text-slate-400">
                  {item.market}
                </span>
              </div>
              <div className="flex items-center gap-3 tabular-nums text-xs">
                <span
                  className={
                    item.bias === 'LONG'
                      ? 'text-emerald-400'
                      : item.bias === 'SHORT'
                      ? 'text-rose-400'
                      : 'text-slate-400'
                  }
                >
                  {item.bias} · {item.confluenceScore}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
              </div>
            </button>
          ))}
        </div>
      </GlassSurface>
    </div>
  );
}
