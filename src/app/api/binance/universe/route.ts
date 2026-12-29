import { NextRequest, NextResponse } from 'next/server';
import { getUniverse } from '@/lib/binance/client';
import { MarketType, QuoteAsset } from '@/lib/types/binance';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const market = (searchParams.get('market') as MarketType | 'ALL') || 'ALL';
    const quotesParam = searchParams.get('quotes');
    const quotes = quotesParam
      ? (quotesParam.split(',') as QuoteAsset[])
      : (['USDT', 'USDC', 'FDUSD'] as QuoteAsset[]);
    const minQuoteVolumeUsd = Number(searchParams.get('minVol') || 0);
    const maxSpreadBps = Number(searchParams.get('maxSpread') || 100);
    const search = searchParams.get('search') || '';

    const data = await getUniverse({
      market,
      quotes,
      minQuoteVolumeUsd,
      maxSpreadBps,
      search,
    });

    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch universe' },
      { status: 500 }
    );
  }
}
