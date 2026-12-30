'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  Activity,
  Command,
  RefreshCw,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  Star,
  User as UserIcon,
  Moon,
  Sun,
  Settings as SettingsIcon,
} from 'lucide-react';
import { useGpuTier } from '@/hooks/useGpuTier';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { sharedWsManager } from '@/lib/binance/wsManager';
import { auth, isFirebaseConfigured } from '@/lib/firebase/client';
import {
  DEFAULT_USER_PREFERENCES,
  loadUserProfile,
  updatePreferences,
  updateWatchlist,
} from '@/lib/firebase/firestore';
import { MarketType, Timeframe } from '@/lib/types/binance';
import { BacktestGateMetrics, ScanResult } from '@/lib/types/engine';
import { UserPreferences } from '@/lib/types/user';
import { AuthModal } from '../auth/AuthModal';
import { GlassSurface } from '../ui/GlassSurface';
import { BacktestGateView } from './BacktestGateView';
import { CommandPalette } from './CommandPalette';
import { MatrixView } from './MatrixView';
import { ScannerTable } from './ScannerTable';
import { SettingsView } from './SettingsView';
import { SetupInspectorDrawer } from './SetupInspectorDrawer';
import { WatchlistView } from './WatchlistView';
import { useTranslation } from '@/lib';
import { cn } from '@/lib/utils/cn';

type ViewTab = 'scanner' | 'matrix' | 'backtest' | 'watchlist' | 'settings';

export function TerminalShell() {
  const { t, lang } = useTranslation();
  const [view, setView] = useState<ViewTab>('scanner');
  const [market, setMarket] = useState<MarketType | 'ALL'>('ALL');
  const [timeframe, setTimeframe] = useState<Timeframe>('1h');
  const [search, setSearch] = useState('');
  const [minScore, setMinScore] = useState(0);
  const [results, setResults] = useState<ScanResult[]>([]);
  const [topBacktest, setTopBacktest] = useState<BacktestGateMetrics | null>(null);
  const [totalUniverse, setTotalUniverse] = useState(0);
  const [source, setSource] = useState<string>('LOADING');
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedSetup, setSelectedSetup] = useState<ScanResult | null>(null);
  const [pendingSetup, setPendingSetup] = useState<ScanResult | null>(null);
  const [adStepsDone, setAdStepsDone] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [unlockedSymbols, setUnlockedSymbols] = useState<string[]>([]);
  const [adBlockDetected, setAdBlockDetected] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [proMode, setProMode] = useState<boolean>(false);

  const [user, setUser] = useState<User | null>(null);
  const [watchlist, setWatchlist] = useState<string[]>(['BTCUSDT', 'ETHUSDT', 'SOLUSDT']);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_USER_PREFERENCES);

  const { resolvedTier, detectedTier, fps } = useGpuTier(preferences.gpuTier);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const profile = await loadUserProfile(u.uid, u.email, u.displayName);
        setWatchlist(profile.watchlist);
        setPreferences(profile.preferences);
      }
    });
  }, []);

  const runScan = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        market,
        timeframe,
        limit: '30',
        search,
      });
      const res = await fetch(`/api/scan?${params.toString()}`, { signal });
      const data = await res.json();
      if (Array.isArray(data.results)) {
        setResults(data.results);
        setTotalUniverse(data.totalUniverse ?? data.results.length);
        setSource(data.source ?? 'LIVE_BINANCE');
        setTopBacktest(data.topBacktest ?? null);
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        // Keep previous results on transient network error
      }
    } finally {
      setLoading(false);
    }
  }, [market, timeframe, search]);

  useEffect(() => {
    const controller = new AbortController();
    runScan(controller.signal);
    return () => controller.abort();
  }, [runScan]);

  // Throttled WebSocket updates for top/watched symbols
  useEffect(() => {
    if (results.length === 0) return;
    const symbols = Array.from(new Set([...watchlist, ...results.slice(0, 10).map((r) => r.symbol)]));
    return sharedWsManager.subscribe(symbols, market === 'SPOT' ? 'SPOT' : 'FUTURES', (upd) => {
      setResults((prev) =>
        prev.map((item) =>
          item.symbol === upd.symbol
            ? { ...item, lastPrice: upd.lastPrice, priceChange24h: upd.priceChangePercent }
            : item
        )
      );
    });
  }, [results.length, watchlist, market]);

  useKeyboardShortcuts({
    onOpenCommandPalette: () => setCmdOpen(true),
    onCloseDrawerOrModal: () => {
      setCmdOpen(false);
      setAuthOpen(false);
      setSelectedSetup(null);
    },
    onNextRow: () => setActiveIndex((i) => Math.min(results.length - 1, i + 1)),
    onPrevRow: () => setActiveIndex((i) => Math.max(0, i - 1)),
    onSelectActiveRow: () => {
      if (results[activeIndex]) setSelectedSetup(results[activeIndex]);
    },
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Anti-inspect / block view-source shortcuts
    const blockContext = (e: MouseEvent) => e.preventDefault();
    const blockKeys = (e: KeyboardEvent) => {
      if (
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ['I', 'J', 'C'].includes(e.key.toUpperCase())) ||
        ((e.ctrlKey || e.metaKey) && ['U', 'S'].includes(e.key.toUpperCase()))
      ) {
        e.preventDefault();
      }
    };
    document.addEventListener('contextmenu', blockContext);
    document.addEventListener('keydown', blockKeys);

    // Touch / click ad trigger (throttled to once every 45s)
    let lastTouchAd = 0;
    const onTouchAd = () => {
      const now = Date.now();
      if (now - lastTouchAd > 45_000) {
        lastTouchAd = now;
        window.open('https://araplhn.org/4/c61fb9f091d5e714d0999623758e9bcb', '_blank', 'noopener,noreferrer');
      }
    };
    document.addEventListener('click', onTouchAd, { passive: true });

    const bait = document.createElement('div');
    bait.className = 'adsbox ad-banner pub_300x250';
    bait.style.cssText = 'position:absolute;top:-9999px;left:-9999px;width:1px;height:1px;';
    document.body.appendChild(bait);
    const timer = setTimeout(() => {
      const blockedByCss =
        bait.offsetHeight === 0 || window.getComputedStyle(bait).display === 'none';
      if (blockedByCss) setAdBlockDetected(true);
      bait.remove();
    }, 300);

    fetch('https://bauval.org/21/abc1b640d86433a922bcea3cb1f71607', { mode: 'no-cors' }).catch(
      () => setAdBlockDetected(true)
    );

    return () => {
      clearTimeout(timer);
      bait.remove();
      document.removeEventListener('contextmenu', blockContext);
      document.removeEventListener('keydown', blockKeys);
      document.removeEventListener('click', onTouchAd);
    };
  }, []);

  const handleInspectSetup = useCallback(
    (setup: ScanResult) => {
      if (!unlockedSymbols.includes(setup.symbol)) {
        setAdStepsDone([false, false, false]);
        setPendingSetup(setup);
      } else {
        setSelectedSetup(setup);
      }
    },
    [unlockedSymbols]
  );

  const AD_LINKS = [
    { label: 'Watch Ad 1 / 3', url: 'https://araplhn.org/4/c61fb9f091d5e714d0999623758e9bcb' },
    { label: 'Watch Ad 2 / 3', url: 'https://asiafilm.org/4/d78cd67a85d1dcb92fe2740a8a1b6fa7' },
    { label: 'Watch Ad 3 / 3', url: 'https://full-measure.org/4/3f5814182d671409a11fd2667aea93e4' },
  ];

  const handleToggleWatchlist = async (symbol: string) => {
    const next = watchlist.includes(symbol)
      ? watchlist.filter((s) => s !== symbol)
      : [...watchlist, symbol];
    setWatchlist(next);
    if (user) await updateWatchlist(user.uid, next);
  };

  const handleUpdatePreferences = async (next: UserPreferences) => {
    setPreferences(next);
    if (user) await updatePreferences(user.uid, next);
  };

  const topSetup = results[0];
  const longCount = results.filter((r) => r.bias === 'LONG').length;
  const shortCount = results.filter((r) => r.bias === 'SHORT').length;

  if (adBlockDetected) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0D131A] p-4 text-slate-100">
        <GlassSurface tier={resolvedTier} elevated className="max-w-md w-full p-6 text-center space-y-4">
          <Shield className="w-10 h-10 text-[#EF5350] mx-auto" />
          <h2 className="text-lg font-semibold">{t('Ad Blocker Detected')}</h2>
          <p className="text-xs text-slate-400">{t('Please disable your ad blocker to access the Crypto Multi-Theory Confluence Terminal and free signals.')}</p>
          <button
            onClick={() => window.location.reload()}
            className="w-full rounded-lg bg-[#26A69A] hover:bg-[#2bbbad] py-2 text-xs font-semibold text-slate-950 transition"
          >
            {t("I've Disabled AdBlock · Refresh")}
          </button>
        </GlassSurface>
      </div>
    );
  }

  return (
    <div className="min-h-screen terminal-bg text-slate-100 selection:bg-sky-500/30">
      <div className="mx-auto max-w-[1440px] px-4 py-4 space-y-4">
        <GlassSurface tier={resolvedTier} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-300">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight text-slate-100">
                {t('CONFLUENCE TERMINAL')}
              </h1>
              <div className="flex items-center gap-2 text-[11px] text-slate-400 tabular-nums">
                <span>{totalUniverse} {t('Pairs')}</span>
                <span>·</span>
                <span className={source === 'LIVE_BINANCE' ? 'text-emerald-400' : 'text-amber-300'}>
                  {source === 'LIVE_BINANCE' ? 'Live' : source === 'DEMO_FIXTURE' ? 'Demo' : '—'}
                </span>
                <span>·</span>
                <span>{resolvedTier.toUpperCase()}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {([
              { id: 'scanner', label: '{t("Scanner")}', icon: SlidersHorizontal },
              { id: 'matrix', label: '{t("Matrix")}', icon: Activity },
              { id: 'backtest', label: '{t("Backtest Gate")}', icon: Shield },
              { id: 'watchlist', label: '{t("Watchlist")}', icon: Star },
              { id: 'settings', label: '{t("Settings")}', icon: SettingsIcon },
            ] as const).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setView(tab.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${{
                    view === tab.id
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-400/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}}}> <Icon className="w-3.5 h-3.5" /> {t(tab.label)}
                </button>
              );
            })}</div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setLanguage((prev) => (prev === 'en' ? 'si' : 'en'))}
                className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/10"
                aria-label="Switch to Sinhala">
                {lang === 'en' ? 'S' : 'En'}
              </button>
              <button
                onClick={() => setLanguage((prev) => (prev === 'en' ? 'ta' : 'en'))}
                className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/10"
                aria-label="Switch to Tamil">
                {lang === 'en' ? 'T' : 'Ta'}
              </button>
            </div>

          {/* Go Pro card */}
          <GlassSurface tier={resolvedTier} className="border-t border-white/10 pt-3">
            <div className="flex items-center gap-2">
              <Star className="w-3.5 h-3.5 text-emerald-400" />
              <a
                href="https://wa.me/94781381040"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/20 px-2.5 py-1.5 text-xs font-medium text-emerald-300 transition"
              >
                {t('Go Pro · Contact')}
              </a>
            </div>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {t('Not financial advice. No accuracy claims can be proven without track record.')}
            </p>
          </GlassSurface>

          {/* Beginner/Pro Mode Toggle */}
          <GlassSurface tier={resolvedTier} className="border-b border-white/10 pb-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400">{t('Mode:')}</span>
              <button
                onClick={() => setProMode((prev) => !prev)}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-xs font-medium transition',
                  proMode
                    ? 'bg-[var(--negative)] text-[var(--negative-foreground)]'
                    : 'bg-[var(--positive)] text-[var(--positive-foreground)]'
                )}
              >
                {proMode ? '{t("Pro Mode")}' : '{t("Beginner Mode")}'
              </button>
              <button
                onClick={() => toggleTheme((prev: any) => prev === 'glass' ? 'cb-safe' : 'glass')}
                className="ml-2 rounded-lg border w-6 h-6 flex items-center justify-center text-xs"
              >
                {lang === 'si' ? 'S' : lang === 'ta' ? 'T' : 'A'}
              </button>
            </div>
          </GlassSurface>

          {/* Live Market Pulse Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
            <GlassSurface tier={resolvedTier} className="px-4 py-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">{t('Universe')}</div>
              <div className="mt-1 text-lg font-semibold text-slate-100">{totalUniverse} {t('Pairs')}</div>
            </GlassSurface>
            <GlassSurface tier={resolvedTier} className="px-4 py-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">{t('Top Confluence')}</div>
              <div className="mt-1 text-lg font-semibold text-sky-300">
                {topSetup ? `${topSetup.symbol} · ${topSetup.confluenceScore}` : '—'}
              </div>
            </GlassSurface>
            <GlassSurface tier={resolvedTier} className="px-4 py-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">{t('Market Breadth')}</div>
              <div className="mt-1 text-lg font-semibold">
                <span className="text-emerald-400">{longCount}L</span>
                <span className="text-slate-600 mx-1.5">/</span>
                <span className="text-rose-400">{shortCount}S</span>
              </div>
            </GlassSurface>
            <GlassSurface tier={resolvedTier} className="px-4 py-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">{t('Active Engine')}</div>
              <div className="mt-1 text-lg font-semibold text-slate-200">{t('7 Theories')}</div>
            </GlassSurface>
          </div>

          {(view === 'scanner' || view === 'matrix') && (
            <GlassSurface tier={resolvedTier} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="{t('Filter symbol...')}"
                    className="rounded-lg border border-white/10 bg-black/40 pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>

                <div className="flex rounded-lg border border-white/10 bg-black/30 p-0.5 text-xs">
                  {(['ALL', 'FUTURES', 'SPOT'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setMarket(m)}
                      className={`rounded-md px-2.5 py-1 transition ${market === m ? 'bg-white/12 text-slate-100' : 'text-slate-400 hover:text-slate-200'}`}>
                      {t(m)}
                    </button>
                  ))}

                  <div className="flex rounded-lg border border-white/10 bg-black/30 p-0.5 text-xs">
                  {(['15m', '1h', '4h', '1d'] as Timeframe[]).map((tf) => (
                    <button
                      key={tf}
                      onClick={() => setTimeframe(tf)}
                      className={`rounded-md px-2.5 py-1 transition ${timeframe === tf ? 'bg-sky-500/20 text-sky-200' : 'text-slate-400 hover:text-slate-200'}`}>
                      {t(tf)}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => runScan()}
                disabled={loading}
                className="flex items-center gap-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-slate-950 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                {loading ? '{t("Scanning...")}' : 'Rescan'}
              </button>
            </GlassSurface>
          )}

          {view === 'scanner' && (
            <ScannerTable
              tier={resolvedTier}
              results={results.filter((r) => r.confluenceScore >= minScore)}
              activeIndex={activeIndex}
              watchlist={watchlist}
              unlockedSymbols={unlockedSymbols}
              loading={loading}
              onSelectRow={(res, idx) => {
                setActiveIndex(idx);
                handleInspectSetup(res);
              }}
              onToggleWatchlist={handleToggleWatchlist}
              onRelaxFilters={() => {
                setMinScore(0);
                setSearch('');
                setMarket('ALL');
              }}
            />
          )}

          {view === 'matrix' && <MatrixView tier={resolvedTier} results={results} onSelect={setSelectedSetup} />}

          {view === 'backtest' && <BacktestGateView tier={resolvedTier} metrics={topBacktest} />}

          {view === 'watchlist' && (
            <WatchlistView
              tier={resolvedTier}
              results={results}
              watchlist={watchlist}
              onSelectRow={(res) => setSelectedSetup(res)}
              onToggleWatchlist={handleToggleWatchlist}
            />
          )}

          {view === 'settings' && (
            <SettingsView
              tier={resolvedTier}
              detectedTier={detectedTier}
              fps={fps}
              preferences={preferences}
              userEmail={user?.email ?? null}
              onUpdatePreferences={handleUpdatePreferences}
              onOpenAuth={() => setAuthOpen(true)}
              onSignOut={() => auth && signOut(auth)}
            />
          )}
        </div>

        {/* Native Banner Container */}
        <div id="container-abc1b640d86433a922bcea3cb1f71607" className="my-2" />

        {/* 60+ Signal Ad Unlock Modal */}
        {pendingSetup && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <GlassSurface tier={resolvedTier} elevated className="w-full max-w-md p-6 space-y-4">
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-100">
                  {t('Unlock 60+ Accurate Signal')} ({pendingSetup.symbol})
                </h3>
                <p className="text-xs text-slate-400">
                  {t('Watch all 3 sponsored links below to unlock')} {pendingSetup.symbol} {t('and all 60+ setups.')}
                </p>
              </div>
              <div className="space-y-2">
                {AD_LINKS.map((ad, idx) => (
                  <a
                    key={ad.url}
                    href={ad.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => {
                      const next: [boolean, boolean, boolean] = [...adStepsDone] as [boolean, boolean, boolean];
                      next[idx] = true;
                      setAdStepsDone(next);
                      if (next.every(Boolean)) {
                        const updated = Array.from(new Set([...unlockedSymbols, pendingSetup.symbol]));
                        setUnlockedSymbols(updated);
                        setSelectedSetup(pendingSetup);
                        setPendingSetup(null);
                      }
                    }}
                    className={`flex items-center justify-between rounded-lg border px-4 py-2.5 text-xs font-medium transition ${{
                      adStepsDone[idx]
                        ? 'border-[#26A69A]/40 bg-[#26A69A]/15 text-[#26A69A]'
                        : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'}}> 
                    <span>{ad.label}</span>
                    <span>{adStepsDone[idx] ? '{t("Completed ✓")}' : '{t("Open Ad →")}'}</span>
                  </a>
                ))}
              </div>
              <button
                onClick={() => setPendingSetup(null)}
                className="w-full rounded-lg border border-white/10 py-2 text-xs text-slate-400 hover:text-slate-200"
              >
                {t('Cancel')}
              </button>
            </GlassSurface>
          </div>
        )}

        <SetupInspectorDrawer
          tier={resolvedTier}
          result={selectedSetup}
          onClose={() => setSelectedSetup(null)}
        />

        <CommandPalette
          open={cmdOpen}
          tier={resolvedTier}
          results={results}
          onClose={() => setCmdOpen(false)}
          onSelectSymbol={(res) => setSelectedSetup(res)}
          onNavigateView={setView}
        />

        <AuthModal open={authOpen} tier={resolvedTier} onClose={() => setAuthOpen(false)} />
      </div>
    </div>
  );
}