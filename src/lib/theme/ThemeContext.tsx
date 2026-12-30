'use client';

import { createContext, useContext, useState, useEffect } from 'react';

type ThemeName =
  | 'midnight'
  | 'oled'
  | 'light'
  | 'tokyo'
  | 'dracula'
  | 'nord'
  | 'catppuccin'
  | 'cyberpunk'
  | 'amber'
  | 'glass'
  | 'cb-safe';

interface ThemeConfig {
  bg: string;
  surface: string;
  border: string;
  positive: string;
  negative: string;
  warning: string;
  muted: string;
  label: string;
  css?: string;
  cssVars?: string;
}

const defaultTheme: ThemeName = 'glass';

// Use any for the themes object to avoid literal type exhaustiveness issues
const themes: any = {
  midnight: {
    bg: '#0d131a',
    surface: '#16222b',
    border: 'rgba(255,255,255,0.08)',
    positive: '#26a69a',
    negative: '#ef5350',
    warning: '#d4a829',
    muted: '#6e7685',
    label: 'Midnight',
  },
  oled: {
    bg: '#000000',
    surface: '#111111',
    border: 'rgba(255,255,255,0.05)',
    positive: '#00e676',
    negative: '#ff5252',
    warning: '#ffb400',
    muted: '#888888',
    label: 'OLED Black',
  },
  light: {
    bg: '#f8f9fa',
    surface: '#ffffff',
    border: 'rgba(0,0,0,0.1)',
    positive: '#10b981',
    negative: '#ef4444',
    warning: '#f59e0b',
    muted: '#6b7280',
    label: 'Light',
  },
  tokyo: {
    bg: '#1a1b26',
    surface: '#24283b',
    border: 'rgba(255,255,255,0.08)',
    positive: '#7aa2f7',
    negative: '#f7768e',
    warning: '#e0af68',
    muted: '#565c64',
    label: 'Tokyo Night',
  },
  dracula: {
    bg: '#282a36',
    surface: '#44475a',
    border: 'rgba(255,255,255,0.08)',
    positive: '#8be9fd',
    negative: '#ff5555',
    warning: '#f1a248',
    muted: '#6272a4',
    label: 'Dracula',
  },
  nord: {
    bg: '#2e3440',
    surface: '#3b4252',
    border: 'rgba(255,255,255,0.08)',
    positive: '#88c0d0',
    negative: '#bf616a',
    warning: '#d3869b',
    muted: '#4c566a',
    label: 'Nord',
  },
  catppuccin: {
    bg: '#1e1e2f',
    surface: '#303446',
    border: 'rgba(255,255,255,0.08)',
    positive: '#8abeb7',
    negative: '#f2d5cf',
    warning: '#eebbcb',
    muted: '#a3b1d1',
    label: 'Catppuccin',
  },
  cyberpunk: {
    bg: '#0a0a1e',
    surface: '#121229',
    border: 'rgba(0,255,255,0.15)',
    positive: '#00ff88',
    negative: '#ff0066',
    warning: '#ffd700',
    muted: '#8892b0',
    label: 'Neon Cyberpunk',
    css: 'html { --neon: #00ff88; }',
  },
  amber: {
    bg: '#1e1a00',
    surface: '#2d2500',
    border: 'rgba(255,193,7,0.15)',
    positive: '#ffd60a',
    negative: '#ff6b35',
    warning: '#e6c600',
    muted: '#a88a00',
    label: 'Amber Terminal',
  },
  glass: {
    bg: '#0d131a',
    surface: 'rgba(22,34,43,0.65)',
    border: 'rgba(255,255,255,0.08)',
    positive: '#26a69a',
    negative: '#ef5350',
    warning: '#d4a829',
    muted: '#6e7685',
    label: 'Glass',
  },
  cb: {
    bg: '#0d131a',
    surface: '#16222b',
    border: '#6b5b9a',
    positive: '#ffb400',
    negative: '#00a3e0',
    warning: '#e6c600',
    muted: '#8e6d97',
    label: 'Colour-Blind Safe',
    cssVars: '--cb-highlight: #ffb400; --cb-accent: #00a3e0;',
  },
}

// Context value type - full record
type FullThemeContextValue = {
  theme: ThemeName;
  setTheme: (name: ThemeName) => void;
  themes: Record<ThemeName, ThemeConfig>;
}

// Simplified context value for hooks that just need theme+toggle
type SimpleThemeContextValue = {
  theme: ThemeName;
  setTheme: (name: ThemeName) => void;
  config: ThemeConfig;
}

// Main context using full type
const ThemeContext = createContext<FullThemeContextValue>({
  theme: defaultTheme,
  setTheme: () => {},
  themes: {} as Record<ThemeName, ThemeConfig>,
});

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeName>(defaultTheme);

  useEffect(() => {
    const stored = localStorage.getItem('agt-theme');
    if (stored) {
      setTheme(stored as ThemeName);
    }
    const config = themes[theme];
    if (config) {
      const root = document.documentElement;
      root.style.setProperty('--bg', config.bg);
      root.style.setProperty('--surface', config.surface);
      root.style.setProperty('--border', config.border);
      root.style.setProperty('--positive', config.positive);
      root.style.setProperty('--negative', config.negative);
      root.style.setProperty('--warning', config.warning);
      root.style.setProperty('--muted', config.muted);
      if (config.css) root.style.setProperty('css', config.css);
      if (config.cssVars) root.style.setProperty('--cb-highlight', config.cssVars);
    }
    localStorage.setItem('agt-theme', theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themes }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeToggle() {
  const { theme, setTheme, themes } = useTheme();

  const toggleTheme = (name: ThemeName) => setTheme(name);

  return { theme, toggleTheme, themes };
}
