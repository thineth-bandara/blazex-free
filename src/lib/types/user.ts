import { MarketType, Timeframe } from './binance';
import { TheoryWeights } from './engine';

export type GpuTierMode = 'auto' | 'glass' | 'solid';

export interface AlertRule {
  id: string;
  symbol: string;
  timeframe: Timeframe;
  minScore: number;
  bias: 'LONG' | 'SHORT' | 'ANY';
  enabled: boolean;
  createdAt: number;
}

export interface JournalEntry {
  id: string;
  symbol: string;
  market: MarketType;
  timeframe: Timeframe;
  bias: 'LONG' | 'SHORT';
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  confluenceScore: number;
  notes: string;
  status: 'OPEN' | 'WIN' | 'LOSS' | 'BREAKEVEN';
  createdAt: number;
}

export interface UserPreferences {
  gpuTier: GpuTierMode;
  defaultTimeframe: Timeframe;
  defaultMarket: MarketType | 'ALL';
  accountSizeUsd: number;
  riskPercent: number;
  theoryWeights: TheoryWeights;
  enabledTheories: Record<keyof TheoryWeights, boolean>;
}

export interface UserProfileData {
  uid: string;
  email: string | null;
  displayName: string | null;
  watchlist: string[];
  alerts: AlertRule[];
  journal: JournalEntry[];
  preferences: UserPreferences;
  updatedAt: number;
}
