import { NextRequest, NextResponse } from 'next/server';
import { getKlines } from '@/lib/binance/client';
import { MarketType, Timeframe } from '@/lib/types/binance';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const symbol = (searchParams.get('symbol') || 'BTCUSDT').toUpperCase();
    const market = (searchParams.get('market') as MarketType) || 'FUTURES';
    const timeframe = (searchParams.get('timeframe') as Timeframe) || '1h';
    const limit = Math.min(500, Math.max(50, Number(searchParams.get('limit') || 200)));

    const data = await getKlines(symbol, market, timeframe, limit);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch klines' },
      { status: 500 }
    );
  }
}
