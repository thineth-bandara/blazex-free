import { NextRequest, NextResponse } from 'next/server';
import { getUniverse } from '@/lib/binance/client';
import { getBatchedKlines } from '@/lib/binance/client';
import { MarketType, QuoteAsset, Timeframe } from '@/lib/types/binance';
import { DEFAULT_THEORY_WEIGHTS, DEFAULT_ENABLED_THEORIES } from '@/lib/engine/registry';
import { scorePairConfluence } from '@/lib/engine/scorer';
import { runWalkForwardBacktest } from '@/lib/engine/backtest';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const market = (searchParams.get('market') as MarketType | 'ALL') || 'ALL';
    const quotesParam = searchParams.get('quotes');
    const quotes = quotesParam
      ? (quotesParam.split(',') as QuoteAsset[])
      : (['USDT', 'USDC', 'FDUSD'] as QuoteAsset[]);
    const minQuoteVolumeUsd = Number(searchParams.get('minVol') || 1_000_000);
    const maxSpreadBps = Number(searchParams.get('maxSpread') || 50);
    const search = searchParams.get('search') || '';
    const limit = Math.min(60, Math.max(5, Number(searchParams.get('limit') || 30)));
    const timeframe = (searchParams.get('timeframe') as Timeframe) || '1h';

    const universe = await getUniverse({
      market,
      quotes,
      minQuoteVolumeUsd,
      maxSpreadBps,
      search,
    });

    const targetPairs = universe.pairs.slice(0, limit);

    // Always fetch live klines; no demo fallback on server
    const klineResults = await getBatchedKlines(
      targetPairs.map((p) => ({
        symbol: p.symbol,
        market: p.market,
        timeframe,
        anchorPrice: p.lastPrice,
      })),
      180
    );

    const results = targetPairs.map((ticker, idx) => {
      const k = klineResults[idx];
      return scorePairConfluence(
        ticker,
        k.candles,
        timeframe,
        k.source,
        DEFAULT_THEORY_WEIGHTS,
        DEFAULT_ENABLED_THEORIES
      );
    });

    results.sort((a, b) => b.confluenceScore - a.confluenceScore);

    const topBacktest =
      results.length > 0 && results[0].candles
        ? runWalkForwardBacktest(results[0].symbol, timeframe, results[0].candles)
        : null;

    const now = Date.now();
    const scanTimestamp = now;
    const source = universe.source as
      | 'LIVE_BINANCE'
      | 'CACHED_BINANCE'
      | 'DEMO_FIXTURE';
    const staleSeconds = source === 'DEMO_FIXTURE' ? 300 : 5; // 5s live, 5min demo

    return NextResponse.json({
      results,
      totalUniverse: universe.totalAvailable,
      filteredUniverse: universe.pairs.length,
      source,
      staleSeconds,
      geoBlocked: universe.geoBlocked,
      topBacktest,
      scannedAt: scanTimestamp,
    });
  } catch (err) {
    // Return empty results on server error, not demo fallback
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Scan failed' },
      { status: 500 }
    );
  }
}
