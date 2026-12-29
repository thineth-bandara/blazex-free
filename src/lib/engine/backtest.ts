import { Candle, Timeframe } from '../types/binance';
import { BacktestGateMetrics } from '../types/engine';
import { atr } from './indicators';
import { analyzeStructure } from './theories/structure';
import { analyzeSmc } from './theories/smc';
import { analyzeWyckoff } from './theories/wyckoff';

export function runWalkForwardBacktest(
  symbol: string,
  timeframe: Timeframe,
  candles: Candle[]
): BacktestGateMetrics {
  const windowSize = 60;
  const atrArr = atr(candles, 14);
  let wins = 0;
  let losses = 0;
  let grossWinR = 0;
  let grossLossR = 0;
  let equityR = 0;
  let peakR = 0;
  let maxDrawdownR = 0;
  const equityCurve: { index: number; rMultiple: number }[] = [{ index: 0, rMultiple: 0 }];

  for (let i = windowSize; i < candles.length - 8; i += 4) {
    const slice = candles.slice(i - windowSize, i + 1);
    const s1 = analyzeStructure(slice);
    const s2 = analyzeSmc(slice);
    const s3 = analyzeWyckoff(slice);

    const longVotes = [s1, s2, s3].filter((s) => s.bias === 'LONG' && s.passed).length;
    const shortVotes = [s1, s2, s3].filter((s) => s.bias === 'SHORT' && s.passed).length;

    if (longVotes < 2 && shortVotes < 2) continue;

    const isLong = longVotes >= 2;
    const entry = candles[i].close;
    const risk = Math.max(atrArr[i] * 1.5, entry * 0.006);
    const sl = isLong ? entry - risk : entry + risk;
    const tp = isLong ? entry + risk * 2.0 : entry - risk * 2.0;

    let outcomeR = 0;
    for (let j = i + 1; j <= Math.min(candles.length - 1, i + 8); j++) {
      const bar = candles[j];
      if (isLong) {
        if (bar.low <= sl) {
          outcomeR = -1;
          break;
        }
        if (bar.high >= tp) {
          outcomeR = 2.0;
          break;
        }
      } else {
        if (bar.high >= sl) {
          outcomeR = -1;
          break;
        }
        if (bar.low <= tp) {
          outcomeR = 2.0;
          break;
        }
      }
    }

    if (outcomeR === 0) {
      const exit = candles[Math.min(candles.length - 1, i + 8)].close;
      outcomeR = Number(((isLong ? exit - entry : entry - exit) / risk).toFixed(2));
    }

    if (outcomeR > 0) {
      wins++;
      grossWinR += outcomeR;
    } else {
      losses++;
      grossLossR += Math.abs(outcomeR);
    }

    equityR = Number((equityR + outcomeR).toFixed(2));
    peakR = Math.max(peakR, equityR);
    maxDrawdownR = Math.max(maxDrawdownR, Number((peakR - equityR).toFixed(2)));
    equityCurve.push({ index: equityCurve.length, rMultiple: equityR });
  }

  const totalSignals = wins + losses;
  const winRate = totalSignals > 0 ? Number(((wins / totalSignals) * 100).toFixed(1)) : 0;
  const profitFactor =
    grossLossR > 0 ? Number((grossWinR / grossLossR).toFixed(2)) : grossWinR > 0 ? 3.0 : 0;
  const expectancyR = totalSignals > 0 ? Number((equityR / totalSignals).toFixed(2)) : 0;

  return {
    symbol,
    timeframe,
    totalSignals,
    winRate,
    profitFactor,
    expectancyR,
    maxDrawdownR,
    walkForwardPassed: totalSignals >= 4 && profitFactor >= 1.15 && expectancyR > 0,
    equityCurve,
  };
}
