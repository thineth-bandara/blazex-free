'use client';

import React from 'react';
import { ResolvedGpuTier } from '@/hooks/useGpuTier';
import { cn } from '@/lib/utils/cn';

interface GlassSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  tier?: ResolvedGpuTier;
  elevated?: boolean;
}

export function GlassSurface({
  tier = 'glass',
  elevated = false,
  className,
  children,
  ...props
}: GlassSurfaceProps) {
  const isGlass = tier === 'glass';

  return (
    <div
      className={cn(
        'rounded-xl border transition-[transform,opacity,border-color] duration-200',
        isGlass
          ? elevated
            ? 'bg-[#16222B]/85 backdrop-blur-md border-white/[0.08] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_20px_50px_rgba(0,0,0,0.55)]'
            : 'bg-[#16222B]/65 backdrop-blur-md border-white/[0.08] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]'
          : elevated
          ? 'bg-[#16222B] border-white/[0.10] shadow-lg'
          : 'bg-[#111921] border-white/[0.08]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
