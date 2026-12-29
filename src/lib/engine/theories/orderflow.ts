import { Candle } from '../../types/binance';
import { Bias, TheorySignal } from '../../types/engine';
import { adx, hurstExponent, macd, rsi } from '../indicators';

export function analyzeOrderflow(candles: Candle[], fundingRate?: number): TheorySignal {
  const closes = candles.map((c) => c.close);
  const rsiArr = rsi(closes, 14);
  const lastRsi = rsiArr[rsiArr.length - 1] ?? 50;
  const { hist } = macd(closes);
  const lastHist = hist[hist.length - 1] ?? 0;
  const adxVal = adx(candles, 14);
  const hurst = hurstExponent(closes);

  // CVD approximation from takerBuyBaseVolume
  let cvdDelta = 0;
  for (const c of candles.slice(-20)) {
    const buyVol = c.takerBuyBaseVolume ?? c.volume * 0.5;
    const sellVol = c.volume - buyVol;
    cvdDelta += buyVol - sellVol;
  }

  let bias: Bias = 'NEUTRAL';
  let score = 52;
  const tags: string[] = [];

  if (cvdDelta > 0 && lastHist > 0 && lastRsi > 48 && lastRsi < 76) {
    bias = 'LONG';
    score = 74 + (adxVal > 22 ? 8 : 0) + (hurst > 0.52 ? 5 : 0);
    tags.push('Positive CVD', 'MACD Bullish');
  } else if (cvdDelta < 0 && lastHist < 0 && lastRsi < 52 && lastRsi > 24) {
    bias = 'SHORT';
    score = 74 + (adxVal > 22 ? 8 : 0) + (hurst > 0.52 ? 5 : 0);
    tags.push('Negative CVD', 'MACD Bearish');
  } else {
    tags.push(`RSI ${lastRsi.toFixed(0)}`, `Hurst ${hurst.toFixed(2)}`);
  }

  if (fundingRate !== undefined && Math.abs(fundingRate) > 0.0005) {
    tags.push(`Funding ${(fundingRate * 100).toFixed(3)}%`);
  }

  return {
    id: 'orderflow',
    name: 'Order Flow & Quant',
    bias,
    score: Math.min(94, score),
    confidence: score >= 75 ? 0.8 : 0.58,
    passed: score >= 65 && bias !== 'NEUTRAL',
    summary: `${tags.join(' · ')} (ADX ${adxVal.toFixed(0)})`,
    keyLevels: [],
    tags,
  };
}
