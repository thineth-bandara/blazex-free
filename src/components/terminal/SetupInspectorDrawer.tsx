'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createChart, CandlestickSeries, UTCTimestamp } from 'lightweight-charts';
import { X, CheckCircle2, XCircle, Download, Copy, AlertTriangle } from 'lucide-react';
import { ResolvedGpuTier } from '@/hooks/useGpuTier';
import { ScanResult, TheoryId } from '@/lib/types/engine';
import { formatPrice, formatRR } from '@/lib/utils/format';
import { GlassSurface } from '../ui/GlassSurface';

interface SetupInspectorDrawerProps {
  tier: ResolvedGpuTier;
  result: ScanResult | null;
  onClose: () => void;
}

export function SetupInspectorDrawer({ tier, result, onClose }: SetupInspectorDrawerProps) {
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const [accountSize, setAccountSize] = useState(10000);
  const [riskPct, setRiskPct] = useState(1.0);
  const [copied, setCopied] = useState(false);

  // Lock background scroll when drawer is open
  useEffect(() => {
    if (!result) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [result]);

  useEffect(() => {
    if (!result || !chartContainerRef.current || !result.candles?.length) return;

    const container = chartContainerRef.current;
    const initialWidth = Math.max(280, container.clientWidth);
    const chart = createChart(container, {
      width: initialWidth,
      height: 280,
      layout: {
        background: { color: '#0D131A' },
        textColor: '#94a3b8',
      },
      grid: {
        vertLines: { color: 'rgba(255,255,255,0.04)' },
        horzLines: { color: 'rgba(255,255,255,0.04)' },
      },
      timeScale: { borderColor: 'rgba(255,255,255,0.08)' },
      rightPriceScale: { borderColor: 'rgba(255,255,255,0.08)' },
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#26A69A',
      downColor: '#EF5350',
      borderVisible: false,
      wickUpColor: '#26A69A',
      wickDownColor: '#EF5350',
    });

    candleSeries.setData(
      result.candles.map((c) => ({
        time: c.time as UTCTimestamp,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }))
    );

    const plan = result.tradePlan;
    candleSeries.createPriceLine({
      price: plan.entryZone[1],
      color: '#38bdf8',
      lineWidth: 1,
      lineStyle: 2,
      title: 'Entry',
    });
    candleSeries.createPriceLine({
      price: plan.stopLoss,
      color: '#EF5350',
      lineWidth: 1,
      lineStyle: 0,
      title: 'SL',
    });
    candleSeries.createPriceLine({
      price: plan.takeProfits[1],
      color: '#26A69A',
      lineWidth: 1,
      lineStyle: 0,
      title: 'TP2',
    });

    chart.timeScale().fitContent();

    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      if (width > 0) {
        chart.applyOptions({ width });
      }
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      chart.remove();
    };
  }, [result]);

  if (!result) return null;

  const plan = result.tradePlan;
  const riskPerUnit = Math.max(1e-9, Math.abs(result.lastPrice - plan.stopLoss));
  const riskUsd = (accountSize * riskPct) / 100;
  const units = riskUsd / riskPerUnit;

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(result, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleExportCsv = () => {
    const rows = [
      ['Symbol', 'Market', 'Timeframe', 'Bias', 'Score', 'EntryLow', 'EntryHigh', 'SL', 'TP1', 'TP2', 'TP3'],
      [
        result.symbol,
        result.market,
        result.timeframe,
        result.bias,
        result.confluenceScore,
        plan.entryZone[0],
        plan.entryZone[1],
        plan.stopLoss,
        plan.takeProfits[0],
        plan.takeProfits[1],
        plan.takeProfits[2],
      ],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${result.symbol}_${result.timeframe}_setup.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-full max-w-2xl p-3">
      <GlassSurface tier={tier} elevated className="flex h-full flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-100">{result.symbol}</h2>
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-300">
                {result.market} · {result.timeframe}
              </span>
              <span className="text-xs font-semibold text-sky-300 tabular-nums">
                Score {result.confluenceScore}/100
              </span>
            </div>
            <p className="text-xs text-slate-400 tabular-nums">
              Last: ${formatPrice(result.lastPrice)} · Regime: {result.regime.replace('_', ' ')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyJson}
              className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10"
            >
              <Copy className="w-3.5 h-3.5" />
              {copied ? 'Copied' : 'JSON'}
            </button>
            <button
              onClick={handleExportCsv}
              className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              onClick={onClose}
              aria-label="Close setup inspector"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#26A69A]/50"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div ref={chartContainerRef} className="w-full rounded-lg overflow-hidden border border-white/10" />

          {plan.htfLtfConflict && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{plan.conflictWarning}</span>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums text-xs">
            <div className="rounded-lg border border-white/8 bg-white/[0.03] p-3">
              <div className="text-slate-400 mb-1">Entry Zone</div>
              <div className="font-mono text-sky-300">
                ${formatPrice(plan.entryZone[0])} – ${formatPrice(plan.entryZone[1])}
              </div>
            </div>
            <div className="rounded-lg border border-white/8 bg-white/[0.03] p-3">
              <div className="text-slate-400 mb-1">ATR Stop Loss</div>
              <div className="font-mono text-rose-400">${formatPrice(plan.stopLoss)}</div>
            </div>
            <div className="rounded-lg border border-white/8 bg-white/[0.03] p-3">
              <div className="text-slate-400 mb-1">TP1 / TP2 / TP3</div>
              <div className="font-mono text-emerald-400">
                ${formatPrice(plan.takeProfits[0])} / ${formatPrice(plan.takeProfits[1])}
              </div>
            </div>
            <div className="rounded-lg border border-white/8 bg-white/[0.03] p-3">
              <div className="text-slate-400 mb-1">Target R:R</div>
              <div className="font-mono text-slate-100">{formatRR(plan.riskReward)}</div>
            </div>
          </div>

          <div className="rounded-lg border border-white/8 bg-white/[0.02] p-4 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Position Size Calculator
            </div>
            <div className="grid grid-cols-3 gap-3 text-xs tabular-nums">
              <div>
                <label className="block text-slate-400 mb-1">Account (USD)</label>
                <input
                  type="number"
                  value={accountSize}
                  onChange={(e) => setAccountSize(Math.max(100, Number(e.target.value)))}
                  className="w-full rounded border border-white/10 bg-black/40 px-2.5 py-1.5 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Risk %</label>
                <input
                  type="number"
                  step="0.25"
                  value={riskPct}
                  onChange={(e) => setRiskPct(Math.max(0.1, Number(e.target.value)))}
                  className="w-full rounded border border-white/10 bg-black/40 px-2.5 py-1.5 text-slate-100"
                />
              </div>
              <div>
                <div className="text-slate-400 mb-1">Position Size</div>
                <div className="py-1.5 font-mono text-emerald-300">
                  {units.toFixed(4)} {result.baseAsset} (${riskUsd.toFixed(0)} risk)
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Multi-Theory Confluence Checklist
            </div>
            {(Object.keys(result.theories) as TheoryId[]).map((id) => {
              const t = result.theories[id];
              return (
                <div
                  key={id}
                  className="flex items-center justify-between rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    {t.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                    <div>
                      <div className="font-medium text-slate-200">{t.name}</div>
                      <div className="text-[11px] text-slate-400">{t.summary}</div>
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div
                      className={
                        t.bias === 'LONG'
                          ? 'text-emerald-400 font-medium'
                          : t.bias === 'SHORT'
                          ? 'text-rose-400 font-medium'
                          : 'text-slate-400'
                      }
                    >
                      {t.bias}
                    </div>
                    <div className="text-[11px] text-slate-500">{t.score}/100</div>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-[11px] text-slate-500 border-t border-white/10 pt-3">
            Disclaimer: Quantitative confluence output is for research and educational analysis only. Not financial advice.
          </p>
        </div>
      </GlassSurface>
    </div>
  );
}
