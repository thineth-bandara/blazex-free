import { Candle } from '../types/binance';

export function ema(values: number[], period: number): number[] {
  if (values.length === 0) return [];
  const k = 2 / (period + 1);
  const out: number[] = [values[0]];
  for (let i = 1; i < values.length; i++) {
    out.push(values[i] * k + out[i - 1] * (1 - k));
  }
  return out;
}

export function sma(values: number[], period: number): number[] {
  const out: number[] = [];
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    out.push(i >= period - 1 ? sum / period : sum / (i + 1));
  }
  return out;
}

export function atr(candles: Candle[], period = 14): number[] {
  if (candles.length === 0) return [];
  const trs: number[] = [candles[0].high - candles[0].low];
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i];
    const prevClose = candles[i - 1].close;
    trs.push(
      Math.max(
        c.high - c.low,
        Math.abs(c.high - prevClose),
        Math.abs(c.low - prevClose)
      )
    );
  }
  return ema(trs, period);
}

export function rsi(closes: number[], period = 14): number[] {
  if (closes.length < 2) return closes.map(() => 50);
  const gains: number[] = [0];
  const losses: number[] = [0];
  for (let i = 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    gains.push(diff > 0 ? diff : 0);
    losses.push(diff < 0 ? -diff : 0);
  }
  const avgGain = ema(gains, period);
  const avgLoss = ema(losses, period);
  return avgGain.map((g, i) => {
    const l = avgLoss[i];
    if (l === 0) return 100;
    const rs = g / l;
    return 100 - 100 / (1 + rs);
  });
}

export function macd(closes: number[]) {
  const fast = ema(closes, 12);
  const slow = ema(closes, 26);
  const line = fast.map((f, i) => f - slow[i]);
  const signal = ema(line, 9);
  const hist = line.map((l, i) => l - signal[i]);
  return { line, signal, hist };
}

export function adx(candles: Candle[], period = 14): number {
  if (candles.length < period + 2) return 20;
  let plusDmSum = 0;
  let minusDmSum = 0;
  let trSum = 0;
  const start = Math.max(1, candles.length - period);
  for (let i = start; i < candles.length; i++) {
    const up = candles[i].high - candles[i - 1].high;
    const down = candles[i - 1].low - candles[i].low;
    plusDmSum += up > down && up > 0 ? up : 0;
    minusDmSum += down > up && down > 0 ? down : 0;
    trSum += Math.max(
      candles[i].high - candles[i].low,
      Math.abs(candles[i].high - candles[i - 1].close),
      Math.abs(candles[i].low - candles[i - 1].close)
    );
  }
  if (trSum === 0) return 15;
  const plusDi = (plusDmSum / trSum) * 100;
  const minusDi = (minusDmSum / trSum) * 100;
  const denom = plusDi + minusDi;
  return denom === 0 ? 15 : (Math.abs(plusDi - minusDi) / denom) * 100;
}

export function hurstExponent(closes: number[]): number {
  if (closes.length < 32) return 0.5;
  const returns: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    returns.push(Math.log(Math.max(1e-9, closes[i]) / Math.max(1e-9, closes[i - 1])));
  }
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  let cumDev = 0;
  let maxDev = -Infinity;
  let minDev = Infinity;
  let sqSum = 0;
  for (const r of returns) {
    const d = r - mean;
    cumDev += d;
    if (cumDev > maxDev) maxDev = cumDev;
    if (cumDev < minDev) minDev = cumDev;
    sqSum += d * d;
  }
  const std = Math.sqrt(sqSum / returns.length);
  if (std === 0) return 0.5;
  const rs = (maxDev - minDev) / std;
  const h = Math.log(Math.max(1e-6, rs)) / Math.log(returns.length);
  return Math.max(0.1, Math.min(0.95, Number(h.toFixed(3))));
}

export interface SwingPoint {
  index: number;
  price: number;
  type: 'HIGH' | 'LOW';
  time: number;
}

export function findSwings(candles: Candle[], lookback = 3): SwingPoint[] {
  const swings: SwingPoint[] = [];
  for (let i = lookback; i < candles.length - lookback; i++) {
    let isHigh = true;
    let isLow = true;
    for (let j = i - lookback; j <= i + lookback; j++) {
      if (j === i) continue;
      if (candles[j].high >= candles[i].high) isHigh = false;
      if (candles[j].low <= candles[i].low) isLow = false;
    }
    if (isHigh) swings.push({ index: i, price: candles[i].high, type: 'HIGH', time: candles[i].time });
    if (isLow) swings.push({ index: i, price: candles[i].low, type: 'LOW', time: candles[i].time });
  }
  return swings;
}
