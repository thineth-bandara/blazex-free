import { Candle } from '../../types/binance';
import { Bias, TheorySignal } from '../../types/engine';
import { findSwings } from '../indicators';

export function analyzeHarmonics(candles: Candle[]): TheorySignal {
  const swings = findSwings(candles, 3).slice(-4);
  const last = candles[candles.length - 1];

  if (swings.length < 4) {
    return {
      id: 'harmonics',
      name: 'Harmonics & Geometry',
      bias: 'NEUTRAL',
      score: 48,
      confidence: 0.42,
      passed: false,
      summary: 'No completed XABCD geometry',
      keyLevels: [],
      tags: ['No Pattern'],
    };
  }

  const [x, a, b, c] = swings;
  const xa = Math.abs(a.price - x.price);
  const ab = Math.abs(b.price - a.price);
  const abRatio = xa > 0 ? ab / xa : 0;

  let pattern = 'ABCD';
  if (abRatio >= 0.58 && abRatio <= 0.66) pattern = 'Gartley';
  else if (abRatio >= 0.36 && abRatio <= 0.52) pattern = 'Bat';
  else if (abRatio >= 0.74 && abRatio <= 0.84) pattern = 'Butterfly';

  const bias: Bias = c.type === 'LOW' && last.close > c.price ? 'LONG' : c.type === 'HIGH' && last.close < c.price ? 'SHORT' : 'NEUTRAL';
  const score = bias !== 'NEUTRAL' ? 72 : 50;

  return {
    id: 'harmonics',
    name: 'Harmonics & Geometry',
    bias,
    score,
    confidence: 0.62,
    passed: score >= 65 && bias !== 'NEUTRAL',
    summary: `${pattern} PRZ (Probabilistic)`,
    keyLevels: [{ label: `${pattern} PRZ`, price: c.price, kind: 'TARGET' }],
    tags: [pattern, 'Probabilistic'],
  };
}
