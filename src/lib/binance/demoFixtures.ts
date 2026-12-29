import { Candle, MarketType, QuoteAsset, Ticker24h, Timeframe } from '../types/binance';

const CORE_BASES = [
  'BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOGE', 'AVAX', 'DOT', 'LINK',
  'MATIC', 'UNI', 'LTC', 'BCH', 'ATOM', 'NEAR', 'APT', 'ARB', 'OP', 'SUI',
  'INJ', 'TIA', 'SEI', 'RUNE', 'AAVE', 'MKR', 'SNX', 'COMP', 'CRV', 'LDO',
  'FET', 'RNDR', 'TAO', 'WLD', 'PEPE', 'SHIB', 'FLOKI', 'BONK', 'WIF', 'ORDI',
  'STX', 'IMX', 'GALA', 'SAND', 'MANA', 'AXS', 'THETA', 'FIL', 'ICP', 'ETC',
  'XLM', 'ALGO', 'VET', 'HBAR', 'EGLD', 'FLOW', 'KAVA', 'ZIL', 'ONE', 'ENJ',
  'CHZ', 'BAT', 'ZRX', '1INCH', 'SUSHI', 'YFI', 'BAL', 'KNC', 'GRT', 'ANKR',
  'STORJ', 'SKL', 'CELO', 'MINA', 'ROSE', 'KSM', 'QTUM', 'ICX', 'ONT', 'IOST',
  'ZEN', 'DASH', 'ZEC', 'XMR', 'XTZ', 'EOS', 'TRX', 'TON', 'NOT', 'JUP',
  'PYTH', 'JTO', 'DYM', 'ALT', 'MANTA', 'STRK', 'PIXEL', 'PORTAL', 'AEVO', 'ENA',
  'W', 'TNSR', 'SAGA', 'OMNI', 'REZ', 'BB', 'IO', 'ZK', 'LISTA', 'ZRO',
  'BLAST', 'RENDER', 'EIGEN', 'SCR', 'HMSTR', 'CATI', 'NEIRO', 'TURBO', 'POL', 'eigen',
  'CFX', 'ACH', 'AGIX', 'OCEAN', 'MASK', 'API3', 'BAND', 'TRB', 'UMA', 'NMR',
  'LPT', 'SSV', 'RPL', 'FXS', 'PENDLE', 'GMX', 'GNS', 'RDNT', 'MAGIC', 'JOE',
  'CAKE', 'BAKE', 'XVS', 'ALPACA', 'TWT', 'SFP', 'C98', 'ID', 'HOOK', 'EDU',
  'ARKM', 'CYBER', 'NFP', 'AI', 'XAI', 'ACE', 'FIDA', 'RAY', 'SRM', 'AUDIO',
  'BLUR', 'LOOKS', 'SUPER', 'ILV', 'PYR', 'GODS', 'VOXEL', 'HIGH', 'COMBO', 'MAV',
  'LQTY', 'SPELL', 'TRU', 'PERP', 'DYDX', 'OP', 'METIS', 'BICO', 'CTSI', 'SYS',
];

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function generateDemoUniverse(): Ticker24h[] {
  const quotes: QuoteAsset[] = ['USDT', 'USDC', 'FDUSD'];
  const markets: MarketType[] = ['SPOT', 'FUTURES'];
  const pairs: Ticker24h[] = [];
  const now = Date.now();

  // Generate ~820 realistic pairs across Spot & Futures
  for (const baseRaw of CORE_BASES) {
    const baseAsset = baseRaw.toUpperCase();
    for (const quoteAsset of quotes) {
      for (const market of markets) {
        if (market === 'FUTURES' && quoteAsset === 'FDUSD') continue;
        const symbol = `${baseAsset}${quoteAsset}`;
        const seed = hashString(`${symbol}_${market}`);
        const rand = seededRandom(seed);

        const basePrice =
          baseAsset === 'BTC' ? 94250 :
          baseAsset === 'ETH' ? 3420 :
          baseAsset === 'SOL' ? 198 :
          baseAsset === 'BNB' ? 685 :
          Number((0.02 + rand() * 45).toFixed(4));

        const changePct = Number(((rand() - 0.46) * 18).toFixed(2));
        const tierMultiplier =
          ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE'].includes(baseAsset) ? 15 : 1;
        const quoteVolume = Math.round((1_200_000 + rand() * 180_000_000) * tierMultiplier);
        const spreadBps = Number((0.4 + rand() * 8.5).toFixed(2));
        const halfSpread = (basePrice * spreadBps) / 20000;

        pairs.push({
          symbol,
          market,
          baseAsset,
          quoteAsset,
          lastPrice: basePrice,
          priceChangePercent: changePct,
          highPrice: Number((basePrice * (1 + Math.abs(changePct) / 100 + 0.015)).toFixed(6)),
          lowPrice: Number((basePrice * (1 - Math.abs(changePct) / 100 - 0.012)).toFixed(6)),
          quoteVolume,
          bidPrice: Number((basePrice - halfSpread).toFixed(6)),
          askPrice: Number((basePrice + halfSpread).toFixed(6)),
          spreadBps,
          fundingRate: market === 'FUTURES' ? Number(((rand() - 0.48) * 0.0012).toFixed(6)) : undefined,
          openInterestUsd: market === 'FUTURES' ? Math.round(quoteVolume * (0.25 + rand() * 0.6)) : undefined,
          updatedAt: now,
        });
      }
    }
  }

  return pairs.sort((a, b) => b.quoteVolume - a.quoteVolume);
}

const TF_SECONDS: Record<Timeframe, number> = {
  '15m': 900,
  '1h': 3600,
  '4h': 14400,
  '1d': 86400,
};

export function generateDemoCandles(
  symbol: string,
  timeframe: Timeframe,
  count = 200,
  anchorPrice?: number
): Candle[] {
  const seed = hashString(`${symbol}_${timeframe}_candles`);
  const rand = seededRandom(seed);
  const stepSec = TF_SECONDS[timeframe];
  const nowSec = Math.floor(Date.now() / 1000);
  const startSec = nowSec - count * stepSec;

  let price = anchorPrice ?? (symbol.startsWith('BTC') ? 94000 : symbol.startsWith('ETH') ? 3400 : 12 + rand() * 80);
  const trendBias = (rand() - 0.48) * 0.003;
  const volScale = 0.006 + rand() * 0.014;

  const candles: Candle[] = [];
  for (let i = 0; i < count; i++) {
    const time = startSec + i * stepSec;
    const cycle = Math.sin(i / 14) * 0.004;
    const shock = (rand() - 0.5) * 2 * volScale;
    const open = price;
    const close = Math.max(0.0001, open * (1 + trendBias + cycle + shock));
    const wickUp = Math.abs(rand() * volScale * 0.9);
    const wickDown = Math.abs(rand() * volScale * 0.9);
    const high = Math.max(open, close) * (1 + wickUp);
    const low = Math.min(open, close) * (1 - wickDown);
    const volume = Math.round((5000 + rand() * 45000) * (1 + Math.abs(shock) * 35));
    const takerBuyRatio = close >= open ? 0.52 + rand() * 0.22 : 0.28 + rand() * 0.22;

    candles.push({
      time,
      open: Number(open.toFixed(6)),
      high: Number(high.toFixed(6)),
      low: Number(low.toFixed(6)),
      close: Number(close.toFixed(6)),
      volume,
      takerBuyBaseVolume: Math.round(volume * takerBuyRatio),
    });

    price = close;
  }

  return candles;
}
