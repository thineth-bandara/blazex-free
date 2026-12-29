import { Candle, MarketType, QuoteAsset, Timeframe } from './binance';

export type TheoryId =
  | 'structure'
  | 'smc'
  | 'mnsr'
  | 'elliott'
  | 'harmonics'
  | 'wyckoff'
  | 'orderflow';

export type Bias = 'LONG' | 'SHORT' | 'NEUTRAL';
export type MarketRegime = 'TRENDING_BULL' | 'TRENDING_BEAR' | 'RANGING' | 'HIGH_VOLATILITY';

export interface TheorySignal {
  id: TheoryId;
  name: string;
  bias: Bias;
  score: number; // 0 to 100
  confidence: number; // 0 to 1
  passed: boolean;
  summary: string;
  keyLevels: {
    label: string;
    price: number;
    kind: 'SUPPORT' | 'RESISTANCE' | 'OB' | 'FVG' | 'TARGET' | 'INVALIDATION';
  }[];
  tags: string[];
}

export interface TradePlan {
  bias: Bias;
  entryZone: [number, number];
  invalidation: number;
  stopLoss: number;
  takeProfits: [number, number, number];
  riskReward: number;
  atr: number;
  htfLtfConflict: boolean;
  conflictWarning?: string;
  positionSizeExample: {
    accountSizeUsd: number;
    riskPercent: number;
    riskAmountUsd: number;
    positionUnits: number;
    notionalUsd: number;
  };
}

export interface ScanResult {
  symbol: string;
  market: MarketType;
  baseAsset: string;
  quoteAsset: QuoteAsset;
  timeframe: Timeframe;
  lastPrice: number;
  priceChange24h: number;
  quoteVolume24h: number;
  spreadBps: number;
  regime: MarketRegime;
  bias: Bias;
  confluenceScore: number; // 0 to 100
  agreementRatio: number; // 0 to 1
  conflictPenalty: number; // 0 to 30
  theories: Record<TheoryId, TheorySignal>;
  tradePlan: TradePlan;
  candles?: Candle[];
  scannedAt: number;
  source: 'LIVE_BINANCE' | 'CACHED_BINANCE' | 'DEMO_FIXTURE';
}

export interface TheoryWeights {
  structure: number;
  smc: number;
  mnsr: number;
  elliott: number;
  harmonics: number;
  wyckoff: number;
  orderflow: number;
}

export interface BacktestGateMetrics {
  symbol: string;
  timeframe: Timeframe;
  totalSignals: number;
  winRate: number;
  profitFactor: number;
  expectancyR: number;
  maxDrawdownR: number;
  walkForwardPassed: boolean;
  equityCurve: { index: number; rMultiple: number }[];
}
