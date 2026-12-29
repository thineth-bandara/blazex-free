import { Candle } from '../../types/binance';
import { Bias, TheorySignal } from '../../types/engine';
import { ema, findSwings } from '../indicators';

export function analyzeStructure(candles: Candle[]): TheorySignal {
  const closes = candles.map((c) => c.close);
  const last = candles[candles.length - 1];
  const ema20 = ema(closes, 20);
  const ema50 = ema(closes, 50);
  const swings = findSwings(candles, 3);

  const highs = swings.filter((s) => s.type === 'HIGH').slice(-3);
  const lows = swings.filter((s) => s.type === 'LOW').slice(-3);

  let hh = false;
  let hl = false;
  let lh = false;
  let ll = false;

  if (highs.length >= 2) {
    hh = highs[highs.length - 1].price > highs[highs.length - 2].price;
    lh = highs[highs.length - 1].price < highs[highs.length - 2].price;
  }
  if (lows.length >= 2) {
    hl = lows[lows.length - 1].price > lows[lows.length - 2].price;
    ll = lows[lows.length - 1].price < lows[lows.length - 2].price;
  }

  const e20 = ema20[ema20.length - 1];
  const e50 = ema50[ema50.length - 1];
  const trendUp = e20 > e50 && last.close > e20;
  const trendDown = e20 < e50 && last.close < e20;

  let bias: Bias = 'NEUTRAL';
  let score = 50;
  const tags: string[] = [];

  if ((hh && hl) || (trendUp && !ll)) {
    bias = 'LONG';
    score = hh && hl && trendUp ? 84 : 68;
    if (hh && hl) tags.push('HH/HL Structure');
    if (trendUp) tags.push('EMA20>EMA50');
  } else if ((lh && ll) || (trendDown && !hh)) {
    bias = 'SHORT';
    score = lh && ll && trendDown ? 84 : 68;
    if (lh && ll) tags.push('LH/LL Structure');
    if (trendDown) tags.push('EMA20<EMA50');
  } else {
    tags.push('Consolidation');
  }

  const support = lows[lows.length - 1]?.price ?? last.low * 0.98;
  const resistance = highs[highs.length - 1]?.price ?? last.high * 1.02;

  return {
    id: 'structure',
    name: 'Structure & Price Action',
    bias,
    score,
    confidence: score >= 75 ? 0.85 : 0.6,
    passed: score >= 65 && bias !== 'NEUTRAL',
    summary: `${bias} market structure (${tags.join(', ')})`,
    keyLevels: [
      { label: 'Swing Support', price: support, kind: 'SUPPORT' },
      { label: 'Swing Resistance', price: resistance, kind: 'RESISTANCE' },
    ],
    tags,
  };
}
