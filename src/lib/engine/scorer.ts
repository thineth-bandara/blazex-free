import { Candle, Ticker24h, Timeframe } from '../types/binance';
import {
  Bias,
  MarketRegime,
  ScanResult,
  TheoryId,
  TheorySignal,
  TheoryWeights,
  TradePlan,
} from '../types/engine';
import { adx, atr, ema } from './indicators';
import { DEFAULT_ENABLED_THEORIES, DEFAULT_THEORY_WEIGHTS, runAllTheories } from './registry';

function detectRegime(candles: Candle[]): MarketRegime {
  const closes = candles.map((c) => c.close);
  const e20 = ema(closes, 20);
  const e50 = ema(closes, 50);
  const adxVal = adx(candles, 14);
  const atrArr = atr(candles, 14);
  const lastClose = closes[closes.length - 1] || 1;
  const atrPct = (atrArr[atrArr.length - 1] || 0) / lastClose;

  if (atrPct > 0.045) return 'HIGH_VOLATILITY';
  if (adxVal >= 22) {
    return e20[e20.length - 1] >= e50[e50.length - 1] ? 'TRENDING_BULL' : 'TRENDING_BEAR';
  }
  return 'RANGING';
}

function buildTradePlan(
  lastPrice: number,
  bias: Bias,
  atrVal: number,
  regime: MarketRegime,
  accountSizeUsd = 10000,
  riskPercent = 1
): TradePlan {
  const safeAtr = Math.max(atrVal, lastPrice * 0.005);
  const isLong = bias !== 'SHORT';
  const entryLow = isLong ? lastPrice - safeAtr * 0.35 : lastPrice;
  const entryHigh = isLong ? lastPrice : lastPrice + safeAtr * 0.35;
  const invalidation = isLong ? lastPrice - safeAtr * 1.4 : lastPrice + safeAtr * 1.4;
  const stopLoss = isLong ? lastPrice - safeAtr * 1.65 : lastPrice + safeAtr * 1.65;
  const riskPerUnit = Math.max(1e-9, Math.abs(lastPrice - stopLoss));

  const tp1 = isLong ? lastPrice + riskPerUnit * 1.5 : lastPrice - riskPerUnit * 1.5;
  const tp2 = isLong ? lastPrice + riskPerUnit * 2.5 : lastPrice - riskPerUnit * 2.5;
  const tp3 = isLong ? lastPrice + riskPerUnit * 4.0 : lastPrice - riskPerUnit * 4.0;

  const riskAmountUsd = (accountSizeUsd * riskPercent) / 100;
  const positionUnits = riskAmountUsd / riskPerUnit;
  const notionalUsd = positionUnits * lastPrice;

  const htfLtfConflict =
    (regime === 'TRENDING_BEAR' && bias === 'LONG') ||
    (regime === 'TRENDING_BULL' && bias === 'SHORT');

  return {
    bias,
    entryZone: [Number(entryLow.toFixed(6)), Number(entryHigh.toFixed(6))],
    invalidation: Number(invalidation.toFixed(6)),
    stopLoss: Number(stopLoss.toFixed(6)),
    takeProfits: [Number(tp1.toFixed(6)), Number(tp2.toFixed(6)), Number(tp3.toFixed(6))],
    riskReward: 2.5,
    atr: Number(safeAtr.toFixed(6)),
    htfLtfConflict,
    conflictWarning: htfLtfConflict
      ? `Counter-trend ${bias} against ${regime.replace('_', ' ')} regime`
      : undefined,
    positionSizeExample: {
      accountSizeUsd,
      riskPercent,
      riskAmountUsd: Number(riskAmountUsd.toFixed(2)),
      positionUnits: Number(positionUnits.toFixed(4)),
      notionalUsd: Number(notionalUsd.toFixed(2)),
    },
  };
}

export function scorePairConfluence(
  ticker: Ticker24h,
  candles: Candle[],
  timeframe: Timeframe,
  source: 'LIVE_BINANCE' | 'CACHED_BINANCE' | 'DEMO_FIXTURE',
  weights: TheoryWeights = DEFAULT_THEORY_WEIGHTS,
  enabled: Record<TheoryId, boolean> = DEFAULT_ENABLED_THEORIES,
  accountSizeUsd = 10000,
  riskPercent = 1
): ScanResult {
  const theories = runAllTheories(candles, ticker.fundingRate);
  const regime = detectRegime(candles);
  const atrArr = atr(candles, 14);
  const lastAtr = atrArr[atrArr.length - 1] ?? ticker.lastPrice * 0.015;

  let longWeight = 0;
  let shortWeight = 0;
  let totalWeight = 0;
  let weightedScoreSum = 0;

  const activeIds = (Object.keys(theories) as TheoryId[]).filter((id) => enabled[id]);

  for (const id of activeIds) {
    const sig: TheorySignal = theories[id];
    const w = weights[id] ?? 1;
    totalWeight += w;
    weightedScoreSum += sig.score * w;
    if (sig.bias === 'LONG') longWeight += w;
    if (sig.bias === 'SHORT') shortWeight += w;
  }

  const dominantWeight = Math.max(longWeight, shortWeight);
  const opposingWeight = Math.min(longWeight, shortWeight);
  const bias: Bias =
    longWeight > shortWeight * 1.1
      ? 'LONG'
      : shortWeight > longWeight * 1.1
      ? 'SHORT'
      : 'NEUTRAL';

  const agreementRatio = totalWeight > 0 ? Number((dominantWeight / totalWeight).toFixed(2)) : 0;
  const conflictPenalty =
    totalWeight > 0 ? Math.round((opposingWeight / totalWeight) * 28) : 0;

  const baseScore = totalWeight > 0 ? weightedScoreSum / totalWeight : 50;
  const confluenceScore = Math.max(
    0,
    Math.min(99, Math.round(baseScore * (0.75 + agreementRatio * 0.35) - conflictPenalty))
  );

  const tradePlan = buildTradePlan(
    ticker.lastPrice,
    bias,
    lastAtr,
    regime,
    accountSizeUsd,
    riskPercent
  );

  return {
    symbol: ticker.symbol,
    market: ticker.market,
    baseAsset: ticker.baseAsset,
    quoteAsset: ticker.quoteAsset,
    timeframe,
    lastPrice: ticker.lastPrice,
    priceChange24h: ticker.priceChangePercent,
    quoteVolume24h: ticker.quoteVolume,
    spreadBps: ticker.spreadBps,
    regime,
    bias,
    confluenceScore,
    agreementRatio,
    conflictPenalty,
    theories,
    tradePlan,
    candles,
    scannedAt: Date.now(),
    source,
  };
}
