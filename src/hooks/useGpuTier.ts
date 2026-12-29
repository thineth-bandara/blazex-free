'use client';

import { useEffect, useState } from 'react';
import { GpuTierMode } from '@/lib/types/user';

export type ResolvedGpuTier = 'glass' | 'solid';

export function useGpuTier(mode: GpuTierMode = 'auto') {
  const [detectedTier, setDetectedTier] = useState<ResolvedGpuTier>('glass');
  const [fps, setFps] = useState<number>(60);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nav = navigator as Navigator & { deviceMemory?: number };
    const lowMem = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;
    const lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;

    if (prefersReduced || lowMem || lowCores) {
      setDetectedTier('solid');
      return;
    }

    // Short 400ms FPS probe
    let frames = 0;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      frames++;
      if (now - start < 400) {
        rafId = requestAnimationFrame(tick);
      } else {
        const measuredFps = Math.round((frames / (now - start)) * 1000);
        setFps(measuredFps);
        setDetectedTier(measuredFps < 38 ? 'solid' : 'glass');
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const resolvedTier: ResolvedGpuTier = mode === 'auto' ? detectedTier : mode;

  return {
    resolvedTier,
    detectedTier,
    fps,
  };
}
