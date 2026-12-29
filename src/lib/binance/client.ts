import {
  Candle,
  MarketType,
  QuoteAsset,
  Ticker24h,
  Timeframe,
  UniverseFilter,
  UniverseResponse,
} from '../types/binance';
import { generateDemoCandles, generateDemoUniverse } from './demoFixtures';
import { mapWithConcurrency, TokenBucketRateLimiter, withExponentialBackoff } from './rateLimiter';

const SPOT_BASE = process.env.BINANCE_SPOT_BASE_URL || 'https://api.binance.com';
const FUTURES_BASE = process.env.BINANCE_FUTURES_BASE_URL || 'https://fapi.binance.com';
const REQUEST_TIMEOUT_MS = Number(process.env.BINANCE_REQUEST_TIMEOUT_MS || 8000);
const MAX_CONCURRENCY = Number(process.env.BINANCE_MAX_CONCURRENCY || 6);

const rateLimiter = new TokenBucketRateLimiter(30, 12);

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const universeCache = new Map<string, CacheEntry<UniverseResponse>>();
const klinesCache = new Map<string, CacheEntry<Candle[]>>();

const QUOTES: QuoteAsset[] = ['USDT', 'USDC', 'FDUSD'];

function extractQuote(symbol: string): { baseAsset: string; quoteAsset: QuoteAsset } | null {
  for (const q of QUOTES) {
    if (symbol.endsWith(q)) {
      return { baseAsset: symbol.slice(0, -q.length), quoteAsset: q };
    }
  }
  return null;
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T> {
  await rateLimiter.acquire(1);
  return withExponentialBackoff(async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} from ${url}`);
      }
      return (await res.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }, 2, 250);
}

interface RawBinanceTicker {
  symbol: string;
  lastPrice: string;
  priceChangePercent: string;
  highPrice: string;
  lowPrice: string;
  quoteVolume: string;
  bidPrice?: string;
  askPrice?: string;
}

async function fetchMarketTickers(market: MarketType): Promise<Ticker24h[]> {
  const base = market === 'SPOT' ? SPOT_BASE : FUTURES_BASE;
  const path = market === 'SPOT' ? '/api/v3/ticker/24hr' : '/fapi/v1/ticker/24hr';
  const raw = await fetchJsonWithTimeout<RawBinanceTicker[]>(`${base}${path}`);
  const now = Date.now();
  const out: Ticker24h[] = [];

  for (const item of raw) {
    const parsed = extractQuote(item.symbol);
    if (!parsed) continue;
    const lastPrice = Number(item.lastPrice);
    const quoteVolume = Number(item.quoteVolume);
    if (!Number.isFinite(lastPrice) || lastPrice <= 0 || !Number.isFinite(quoteVolume)) continue;

    const bid = Number(item.bidPrice || lastPrice);
    const ask = Number(item.askPrice || lastPrice);
    const spreadBps =
      bid > 0 && ask >= bid ? Number((((ask - bid) / lastPrice) * 10000).toFixed(2)) : 1.5;

    out.push({
      symbol: item.symbol,
      market,
      baseAsset: parsed.baseAsset,
      quoteAsset: parsed.quoteAsset,
      lastPrice,
      priceChangePercent: Number(item.priceChangePercent) || 0,
      highPrice: Number(item.highPrice) || lastPrice,
      lowPrice: Number(item.lowPrice) || lastPrice,
      quoteVolume,
      bidPrice: bid,
      askPrice: ask,
      spreadBps,
      updatedAt: now,
    });
  }
  return out;
}

export async function getUniverse(filter?: Partial<UniverseFilter>): Promise<UniverseResponse> {
  const cacheKey = 'ALL_UNIVERSE';
  const cached = universeCache.get(cacheKey);
  let baseResponse: UniverseResponse;

  if (cached && cached.expiresAt > Date.now()) {
    baseResponse = { ...cached.data, source: 'CACHED_BINANCE' };
  } else {
    try {
      const [spot, futures] = await Promise.all([
        fetchMarketTickers('SPOT'),
        fetchMarketTickers('FUTURES'),
      ]);
      const combined = [...spot, ...futures].sort((a, b) => b.quoteVolume - a.quoteVolume);
      baseResponse = {
        pairs: combined,
        totalAvailable: combined.length,
        source: 'LIVE_BINANCE',
        geoBlocked: false,
        fetchedAt: Date.now(),
      };
      universeCache.set(cacheKey, { data: baseResponse, expiresAt: Date.now() + 30_000 });
    } catch {
      const demo = generateDemoUniverse();
      baseResponse = {
        pairs: demo,
        totalAvailable: demo.length,
        source: 'DEMO_FIXTURE',
        geoBlocked: true,
        fetchedAt: Date.now(),
      };
      universeCache.set(cacheKey, { data: baseResponse, expiresAt: Date.now() + 60_000 });
    }
  }

  const marketFilter = filter?.market ?? 'ALL';
  const quotesFilter = filter?.quotes ?? QUOTES;
  const minVol = filter?.minQuoteVolumeUsd ?? 0;
  const maxSpread = filter?.maxSpreadBps ?? 100;
  const search = (filter?.search ?? '').trim().toUpperCase();

  const filtered = baseResponse.pairs.filter((p) => {
    if (marketFilter !== 'ALL' && p.market !== marketFilter) return false;
    if (!quotesFilter.includes(p.quoteAsset)) return false;
    if (p.quoteVolume < minVol) return false;
    if (p.spreadBps > maxSpread) return false;
    if (search && !p.symbol.includes(search) && !p.baseAsset.includes(search)) return false;
    return true;
  });

  return {
    ...baseResponse,
    pairs: filtered,
  };
}

export async function getKlines(
  symbol: string,
  market: MarketType,
  timeframe: Timeframe,
  limit = 200,
  anchorPrice?: number
): Promise<{ candles: Candle[]; source: 'LIVE_BINANCE' | 'CACHED_BINANCE' | 'DEMO_FIXTURE' }> {
  const key = `${market}:${symbol}:${timeframe}:${limit}`;
  const cached = klinesCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return { candles: cached.data, source: 'CACHED_BINANCE' };
  }

  const base = market === 'SPOT' ? SPOT_BASE : FUTURES_BASE;
  const path = market === 'SPOT' ? '/api/v3/klines' : '/fapi/v1/klines';
  const url = `${base}${path}?symbol=${encodeURIComponent(symbol)}&interval=${timeframe}&limit=${limit}`;

  try {
    const raw = await fetchJsonWithTimeout<(string | number)[][]>(url);
    const candles: Candle[] = raw.map((k) => ({
      time: Math.floor(Number(k[0]) / 1000),
      open: Number(k[1]),
      high: Number(k[2]),
      low: Number(k[3]),
      close: Number(k[4]),
      volume: Number(k[5]),
      takerBuyBaseVolume: Number(k[9]),
    }));
    klinesCache.set(key, { data: candles, expiresAt: Date.now() + 20_000 });
    return { candles, source: 'LIVE_BINANCE' };
  } catch {
    const demo = generateDemoCandles(symbol, timeframe, limit, anchorPrice);
    klinesCache.set(key, { data: demo, expiresAt: Date.now() + 60_000 });
    return { candles: demo, source: 'DEMO_FIXTURE' };
  }
}

export async function getBatchedKlines(
  requests: { symbol: string; market: MarketType; timeframe: Timeframe; anchorPrice?: number }[],
  limit = 200
) {
  return mapWithConcurrency(requests, MAX_CONCURRENCY, async (req) => {
    const res = await getKlines(req.symbol, req.market, req.timeframe, limit, req.anchorPrice);
    return { ...req, ...res };
  });
}
