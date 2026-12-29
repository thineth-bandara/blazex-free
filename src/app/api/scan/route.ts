import { NextRequest, NextResponse } from 'next/server';
import { getBatchedKlines, getUniverse } from '@/lib/binance/client';
import { runWalkForwardBacktest } from '@/lib/engine/backtest';
import { DEFAULT_ENABLED_THEORIES, DEFAULT_THEORY_WEIGHTS } from '@/lib/engine/registry';
import { scorePairConfluence } from '@/lib/engine/scorer';
import { MarketType, QuoteAsset, Timeframe } from '@/lib/types/binance';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const market = (searchParams.get('market') as MarketType | 'ALL') || 'ALL';
    const timeframe = (searchParams.get('timeframe') as Timeframe) || '1h';
    const limit = Math.min(60, Math.max(5, Number(searchParams.get('limit') || 30)));
    const search = searchParams.get('search') || '';
    const minVol = Number(searchParams.get('minVol') || 1_000_000);
    const quotesParam = searchParams.get('quotes');
    const quotes = quotesParam
      ? (quotesParam.split(',') as QuoteAsset[])
      : (['USDT', 'USDC', 'FDUSD'] as QuoteAsset[]);

    const universe = await getUniverse({
      market,
      quotes,
      minQuoteVolumeUsd: minVol,
      maxSpreadBps: 50,
      search,
    });

    const targetPairs = universe.pairs.slice(0, limit);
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

    return NextResponse.json({
      results,
      totalUniverse: universe.totalAvailable,
      filteredUniverse: universe.pairs.length,
      source: universe.source,
      geoBlocked: universe.geoBlocked,
      topBacktest,
      scannedAt: Date.now(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Scan failed' },
      { status: 500 }
    );
  }
}
