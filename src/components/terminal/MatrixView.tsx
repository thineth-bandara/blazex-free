'use client';

import React from 'react';
import { ResolvedGpuTier } from '@/hooks/useGpuTier';
import { ScanResult, TheoryId } from '@/lib/types/engine';
import { cn } from '@/lib/utils/cn';
import { GlassSurface } from '../ui/GlassSurface';

interface MatrixViewProps {
  tier: ResolvedGpuTier;
  results: ScanResult[];
  onSelect: (res: ScanResult) => void;
}

const THEORY_LABELS: { id: TheoryId; short: string }[] = [
  { id: 'structure', short: 'STR' },
  { id: 'smc', short: 'SMC' },
  { id: 'mnsr', short: 'MNSR' },
  { id: 'elliott', short: 'EW' },
  { id: 'harmonics', short: 'HARM' },
  { id: 'wyckoff', short: 'WYCK' },
  { id: 'orderflow', short: 'FLOW' },
];

export function MatrixView({ tier, results, onSelect }: MatrixViewProps) {
  return (
    <GlassSurface tier={tier} className="overflow-hidden">
      <div className="border-b border-white/10 px-4 py-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-100">Theory Confluence Matrix</h3>
        <span className="text-xs text-slate-400">Click any row to inspect chart & trade plan</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left tabular-nums">
          <thead className="border-b border-white/10 bg-white/[0.02] text-[11px] uppercase text-slate-400">
            <tr>
              <th className="py-2.5 px-3">Pair</th>
              {THEORY_LABELS.map((t) => (
                <th key={t.id} className="py-2.5 px-2 text-center">
                  {t.short}
                </th>
              ))}
              <th className="py-2.5 px-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {results.slice(0, 30).map((r) => (
              <tr
                key={`${r.market}-${r.symbol}`}
                onClick={() => onSelect(r)}
                className="cursor-pointer hover:bg-white/[0.04]"
              >
                <td className="py-2 px-3 font-medium text-slate-100">
                  {r.symbol}{' '}
                  <span className="text-[10px] text-slate-500">{r.market === 'FUTURES' ? 'P' : 'S'}</span>
                </td>
                {THEORY_LABELS.map((t) => {
                  const sig = r.theories[t.id];
                  return (
                    <td key={t.id} className="py-2 px-2 text-center">
                      <span
                        className={cn(
                          'inline-block w-12 rounded py-0.5 text-[11px] font-medium',
                          sig.bias === 'LONG'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : sig.bias === 'SHORT'
                            ? 'bg-rose-500/15 text-rose-300'
                            : 'bg-white/5 text-slate-500'
                        )}
                      >
                        {sig.score}
                      </span>
                    </td>
                  );
                })}
                <td className="py-2 px-3 text-right font-semibold text-sky-300">
                  {r.confluenceScore}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </GlassSurface>
  );
}
