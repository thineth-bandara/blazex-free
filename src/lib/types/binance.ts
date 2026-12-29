export type MarketType = 'SPOT' | 'FUTURES';
export type QuoteAsset = 'USDT' | 'USDC' | 'FDUSD';
export type Timeframe = '15m' | '1h' | '4h' | '1d';

export interface Candle {
  time: number; // Unix timestamp in seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  takerBuyBaseVolume?: number;
}

export interface Ticker24h {
  symbol: string;
  market: MarketType;
  baseAsset: string;
  quoteAsset: QuoteAsset;
  lastPrice: number;
  priceChangePercent: number;
  highPrice: number;
  lowPrice: number;
  quoteVolume: number;
  bidPrice: number;
  askPrice: number;
  spreadBps: number;
  fundingRate?: number;
  openInterestUsd?: number;
  updatedAt: number;
}

export interface UniverseFilter {
  market: MarketType | 'ALL';
  quotes: QuoteAsset[];
  minQuoteVolumeUsd: number;
  maxSpreadBps: number;
  search?: string;
}

export interface UniverseResponse {
  pairs: Ticker24h[];
  totalAvailable: number;
  source: 'LIVE_BINANCE' | 'CACHED_BINANCE' | 'DEMO_FIXTURE';
  geoBlocked: boolean;
  fetchedAt: number;
}
