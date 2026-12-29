'use client';

import { useEffect } from 'react';

interface ShortcutHandlers {
  onOpenCommandPalette: () => void;
  onCloseDrawerOrModal: () => void;
  onNextRow: () => void;
  onPrevRow: () => void;
  onSelectActiveRow: () => void;
}

export function useKeyboardShortcuts(handlers: ShortcutHandlers) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handlers.onOpenCommandPalette();
        return;
      }

      if (e.key === 'Escape') {
        handlers.onCloseDrawerOrModal();
        return;
      }

      if (isInput) return;

      if (e.key === '/') {
        e.preventDefault();
        handlers.onOpenCommandPalette();
      } else if (e.key === 'j') {
        e.preventDefault();
        handlers.onNextRow();
      } else if (e.key === 'k') {
        e.preventDefault();
        handlers.onPrevRow();
      } else if (e.key === 'Enter') {
        handlers.onSelectActiveRow();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlers]);
}
