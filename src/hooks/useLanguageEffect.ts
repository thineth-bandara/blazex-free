import { useEffect } from 'react';

export function useLanguageEffect() {
  useEffect(() => {
    // Set document dir for RTL support if needed
    const html = document.documentElement;
    html.setAttribute('lang', 'en');
    html.setAttribute('data-text-direction', 'ltr');
  }, []);
}