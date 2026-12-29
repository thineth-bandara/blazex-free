import { Candle } from '../types/binance';
import { TheoryId, TheorySignal, TheoryWeights } from '../types/engine';
import { analyzeElliott } from './theories/elliott';
import { analyzeHarmonics } from './theories/harmonics';
import { analyzeMnsr } from './theories/mnsr';
import { analyzeOrderflow } from './theories/orderflow';
import { analyzeSmc } from './theories/smc';
import { analyzeStructure } from './theories/structure';
import { analyzeWyckoff } from './theories/wyckoff';

export const DEFAULT_THEORY_WEIGHTS: TheoryWeights = {
  structure: 1.2,
  smc: 1.3,
  mnsr: 1.0,
  elliott: 0.75,
  harmonics: 0.75,
  wyckoff: 1.1,
  orderflow: 1.15,
};

export const DEFAULT_ENABLED_THEORIES: Record<TheoryId, boolean> = {
  structure: true,
  smc: true,
  mnsr: true,
  elliott: true,
  harmonics: true,
  wyckoff: true,
  orderflow: true,
};

export function runAllTheories(
  candles: Candle[],
  fundingRate?: number
): Record<TheoryId, TheorySignal> {
  return {
    structure: analyzeStructure(candles),
    smc: analyzeSmc(candles),
    mnsr: analyzeMnsr(candles),
    elliott: analyzeElliott(candles),
    harmonics: analyzeHarmonics(candles),
    wyckoff: analyzeWyckoff(candles),
    orderflow: analyzeOrderflow(candles, fundingRate),
  };
}
