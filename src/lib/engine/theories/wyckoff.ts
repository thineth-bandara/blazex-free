import { Candle } from '../../types/binance';
import { Bias, TheorySignal } from '../../types/engine';

export function analyzeWyckoff(candles: Candle[]): TheorySignal {
  const recent = candles.slice(-52);
  const last = recent[recent.length - 1];
  const high52 = Math.max(...recent.map((c) => c.high));
  const low52 = Math.min(...recent.map((c) => c.low));
  const kijun = (high52 + low52) / 2;

  const recent9 = recent.slice(-9);
  const tenkan = (Math.max(...recent9.map((c) => c.high)) + Math.min(...recent9.map((c) => c.low))) / 2;

  // Volume-weighted average price (VWAP) over recent window
  let pvSum = 0;
  let vSum = 0;
  for (const c of recent) {
    const typical = (c.high + c.low + c.close) / 3;
    pvSum += typical * c.volume;
    vSum += c.volume;
  }
  const vwap = vSum > 0 ? pvSum / vSum : last.close;

  let bias: Bias = 'NEUTRAL';
  let score = 52;
  const tags: string[] = [];

  if (last.close > kijun && tenkan >= kijun && last.close > vwap) {
    bias = 'LONG';
    score = 79;
    tags.push('Above Kumo/Kijun', 'Above VWAP', 'Markup/Accumulation');
  } else if (last.close < kijun && tenkan <= kijun && last.close < vwap) {
    bias = 'SHORT';
    score = 79;
    tags.push('Below Kumo/Kijun', 'Below VWAP', 'Markdown/Distribution');
  } else {
    tags.push('Wyckoff Range');
  }

  return {
    id: 'wyckoff',
    name: 'Wyckoff, Ichimoku & AMT',
    bias,
    score,
    confidence: score >= 75 ? 0.8 : 0.55,
    passed: score >= 65 && bias !== 'NEUTRAL',
    summary: tags.join(' · '),
    keyLevels: [
      { label: 'VWAP', price: vwap, kind: 'SUPPORT' },
      { label: 'Kijun-sen', price: kijun, kind: 'RESISTANCE' },
    ],
    tags,
  };
}
