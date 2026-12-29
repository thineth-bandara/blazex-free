import { Candle } from '../../types/binance';
import { Bias, TheorySignal } from '../../types/engine';

export function analyzeMnsr(candles: Candle[]): TheorySignal {
  const last = candles[candles.length - 1];
  const recent = candles.slice(-60);
  const highs = recent.map((c) => c.high);
  const lows = recent.map((c) => c.low);
  const maxH = Math.max(...highs);
  const minL = Math.min(...lows);
  const range = Math.max(1e-9, maxH - minL);
  const pos = (last.close - minL) / range;

  // Psychological round number proximity
  const magnitude = Math.pow(10, Math.floor(Math.log10(Math.max(1e-6, last.close))));
  const roundLevel = Math.round(last.close / magnitude) * magnitude;
  const distToRoundPct = Math.abs(last.close - roundLevel) / last.close;

  let bias: Bias = 'NEUTRAL';
  let score = 52;
  const tags: string[] = [];

  if (pos < 0.28) {
    bias = 'LONG';
    score = 76;
    tags.push('Demand Zone');
  } else if (pos > 0.72) {
    bias = 'SHORT';
    score = 76;
    tags.push('Supply Zone');
  } else {
    tags.push('Mid-Range Equilibrium');
  }

  if (distToRoundPct < 0.008) {
    score += 8;
    tags.push('Psych Level');
  }

  return {
    id: 'mnsr',
    name: 'MNSR (Supply/Demand)',
    bias,
    score: Math.min(92, score),
    confidence: score >= 70 ? 0.78 : 0.55,
    passed: score >= 65 && bias !== 'NEUTRAL',
    summary: `${tags.join(' · ')} (${(pos * 100).toFixed(0)}% range)`,
    keyLevels: [
      { label: 'Demand Base', price: minL, kind: 'SUPPORT' },
      { label: 'Supply Cap', price: maxH, kind: 'RESISTANCE' },
    ],
    tags,
  };
}
