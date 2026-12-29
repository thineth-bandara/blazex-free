import { Candle } from '../../types/binance';
import { Bias, TheorySignal } from '../../types/engine';
import { findSwings } from '../indicators';

export function analyzeSmc(candles: Candle[]): TheorySignal {
  const last = candles[candles.length - 1];
  const prev = candles[candles.length - 2] ?? last;
  const swings = findSwings(candles, 3);
  const lastHigh = swings.filter((s) => s.type === 'HIGH').pop();
  const lastLow = swings.filter((s) => s.type === 'LOW').pop();

  let bullishFvg: number | null = null;
  let bearishFvg: number | null = null;

  for (let i = candles.length - 15; i < candles.length - 1; i++) {
    if (i < 2) continue;
    const c0 = candles[i - 2];
    const c2 = candles[i];
    if (c2.low > c0.high) {
      bullishFvg = (c2.low + c0.high) / 2;
    }
    if (c2.high < c0.low) {
      bearishFvg = (c2.high + c0.low) / 2;
    }
  }

  const bosUp = lastHigh ? last.close > lastHigh.price : false;
  const bosDown = lastLow ? last.close < lastLow.price : false;
  const sweepLow = lastLow ? prev.low < lastLow.price && last.close > lastLow.price : false;
  const sweepHigh = lastHigh ? prev.high > lastHigh.price && last.close < lastHigh.price : false;

  let bias: Bias = 'NEUTRAL';
  let score = 48;
  const tags: string[] = [];

  if (bosUp || sweepLow || (bullishFvg && last.close >= bullishFvg)) {
    bias = 'LONG';
    score = 66 + (bosUp ? 12 : 0) + (sweepLow ? 10 : 0) + (bullishFvg ? 6 : 0);
    if (bosUp) tags.push('Bullish BOS');
    if (sweepLow) tags.push('SSL Sweep');
    if (bullishFvg) tags.push('Bullish FVG');
  } else if (bosDown || sweepHigh || (bearishFvg && last.close <= bearishFvg)) {
    bias = 'SHORT';
    score = 66 + (bosDown ? 12 : 0) + (sweepHigh ? 10 : 0) + (bearishFvg ? 6 : 0);
    if (bosDown) tags.push('Bearish BOS');
    if (sweepHigh) tags.push('BSL Sweep');
    if (bearishFvg) tags.push('Bearish FVG');
  } else {
    tags.push('No Active Displacement');
  }

  score = Math.min(96, score);
  const keyLevels: TheorySignal['keyLevels'] = [];
  if (bullishFvg) keyLevels.push({ label: 'Bullish FVG', price: bullishFvg, kind: 'FVG' });
  if (bearishFvg) keyLevels.push({ label: 'Bearish FVG', price: bearishFvg, kind: 'FVG' });
  if (lastLow) keyLevels.push({ label: 'Bullish OB', price: lastLow.price, kind: 'OB' });

  return {
    id: 'smc',
    name: 'SMC & ICT',
    bias,
    score,
    confidence: score >= 75 ? 0.82 : 0.58,
    passed: score >= 65 && bias !== 'NEUTRAL',
    summary: tags.join(' · '),
    keyLevels,
    tags,
  };
}
