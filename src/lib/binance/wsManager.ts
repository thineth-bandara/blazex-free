'use client';

import { MarketType } from '../types/binance';

export interface MiniTickerUpdate {
  symbol: string;
  lastPrice: number;
  priceChangePercent: number;
}

type Listener = (update: MiniTickerUpdate) => void;

export class BinanceWsManager {
  private ws: WebSocket | null = null;
  private listeners = new Set<Listener>();
  private lastEmit = new Map<string, number>();
  private throttleMs: number;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private activeSymbols: string[] = [];
  private market: MarketType = 'FUTURES';

  constructor(throttleMs = 500) {
    this.throttleMs = throttleMs;
  }

  subscribe(symbols: string[], market: MarketType, listener: Listener): () => void {
    this.listeners.add(listener);
    const normalized = symbols.slice(0, 20).map((s) => s.toLowerCase());
    const changed =
      this.market !== market ||
      normalized.join(',') !== this.activeSymbols.join(',');

    if (changed && normalized.length > 0) {
      this.activeSymbols = normalized;
      this.market = market;
      this.connect();
    }

    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) {
        this.disconnect();
      }
    };
  }

  private connect() {
    this.disconnect();
    if (typeof window === 'undefined' || this.activeSymbols.length === 0) return;

    const streams = this.activeSymbols.map((s) => `${s}@miniTicker`).join('/');
    const base =
      this.market === 'FUTURES'
        ? 'wss://fstream.binance.com/stream?streams='
        : 'wss://stream.binance.com:9443/stream?streams=';

    try {
      this.ws = new WebSocket(`${base}${streams}`);
      this.ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          const d = msg?.data;
          if (!d?.s || !d?.c) return;
          const now = Date.now();
          const prev = this.lastEmit.get(d.s) ?? 0;
          if (now - prev < this.throttleMs) return;
          this.lastEmit.set(d.s, now);

          const open = Number(d.o);
          const close = Number(d.c);
          const pct = open > 0 ? ((close - open) / open) * 100 : 0;

          const update: MiniTickerUpdate = {
            symbol: d.s,
            lastPrice: close,
            priceChangePercent: Number(pct.toFixed(2)),
          };
          this.listeners.forEach((fn) => fn(update));
        } catch {
          // Ignore malformed frames
        }
      };

      this.ws.onerror = () => {
        this.scheduleReconnect();
      };

      this.ws.onclose = () => {
        if (this.listeners.size > 0) {
          this.scheduleReconnect();
        }
      };
    } catch {
      // Geo-blocked or offline; UI continues smoothly with REST/demo data
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.listeners.size > 0) {
        this.connect();
      }
    }, 5000);
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.onerror = null;
      this.ws.close();
      this.ws = null;
    }
  }
}

export const sharedWsManager = new BinanceWsManager(500);
