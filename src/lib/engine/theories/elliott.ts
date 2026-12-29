import { Candle } from '../../types/binance';
import { Bias, TheorySignal } from '../../types/engine';
import { findSwings } from '../indicators';

export function analyzeElliott(candles: Candle[]): TheorySignal {
  const swings = findSwings(candles, 4).slice(-5);
  const last = candles[candles.length - 1];

  if (swings.length < 4) {
    return {
      id: 'elliott',
      name: 'Elliott Wave (Heuristic)',
      bias: 'NEUTRAL',
      score: 45,
      confidence: 0.4,
      passed: false,
      summary: 'Insufficient swing pivots for wave count',
      keyLevels: [],
      tags: ['Ambiguous'],
    };
  }

  const first = swings[0];
  const latest = swings[swings.length - 1];
  const netMove = latest.price - first.price;
  const retracement = Math.abs(last.close - latest.price) / Math.max(1e-9, Math.abs(netMove));

  let bias: Bias = 'NEUTRAL';
  let score = 55;
  const tags: string[] = [];

  if (netMove > 0 && retracement >= 0.35 && retracement <= 0.72) {
    bias = 'LONG';
    score = 74;
    tags.push('Wave 4/2 Retrace', 'Fib 0.382-0.618');
  } else if (netMove < 0 && retracement >= 0.35 && retracement <= 0.72) {
    bias = 'SHORT';
    score = 74;
    tags.push('Bearish Wave Retrace', 'Fib 0.382-0.618');
  } else {
    bias = netMove > 0 ? 'LONG' : 'SHORT';
    score = 58;
    tags.push('Heuristic Impulse');
  }

  return {
    id: 'elliott',
    name: 'Elliott Wave (Heuristic)',
    bias,
    score,
    confidence: 0.58,
    passed: score >= 65,
    summary: `${tags.join(' · ')} (Probabilistic)`,
    keyLevels: [{ label: 'Wave Pivot', price: latest.price, kind: 'TARGET' }],
    tags,
  };
}
