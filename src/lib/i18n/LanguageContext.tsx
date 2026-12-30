import { createContext, useContext, useState, useEffect } from 'react';

type Language = 'en' | 'si' | 'ta';

const defaultLanguage: Language = 'en';

const translations: Record<Language, Record<string, string>> = {
  en: {
    // TerminalShell
    'CONFLUENCE TERMINAL': 'CONFLUENCE TERMINAL',
    'Scanner': 'Scanner',
    'Matrix': 'Matrix',
    'Backtest Gate': 'Backtest Gate',
    'Watchlist': 'Watchlist',
    'Settings': 'Settings',
    '⌘K': 'Ctrl+K',
    'search': 'Search...',
    'Filter symbol...': 'Filter symbol...',
    'ALL': 'ALL',
    'FUTURES': 'FUTURES',
    'SPOT': 'SPOT',
    '15m': '15m',
    '1h': '1h',
    '4h': '4h',
    '1d': '1d',
    'Universe': 'Universe',
    'Top Confluence': 'Top Confluence',
    'Market Breadth': 'Market Breadth',
    'Active Engine': 'Active Engine',
    'Pairs': 'Pairs',
    'Signal': 'Signal',
    'Long': 'Long',
    'Short': 'Short',
    'Confluence': 'Confluence',
    'Agree': 'Agree',
    'R:R': 'R:R',
    'Grade': 'Grade',
    'WATCH': 'WATCH',
    'A+': 'A+',
    'A': 'A',
    'B': 'B',
    'AD Blocker Detected': 'Ad Blocker Detected',
    'Please disable your ad blocker': 'Please disable your ad blocker to access the Crypto Multi-Theory Confluence Terminal and free signals.',
    'I\'ve Disabled AdBlock · Refresh': 'I\'ve Disabled AdBlock · Refresh',
    'Go Pro · Contact': 'Go Pro · Contact',
    'Not financial advice. No accuracy claims can be proven without track record.': 'Not financial advice. No accuracy claims can be proven without track record.',
    'Ad Blocker Detected': 'Ad Blocker Detected',
    'Please disable your ad blocker to access the Crypto Multi-Theory Confluence Terminal and free signals.': 'Please disable your ad blocker to access the Crypto Multi-Theory Confluence Terminal and free signals.',
    'I\'ve Disabled AdBlock · Refresh': 'I\'ve Disabled AdBlock · Refresh',
    // SettingsView
    'Adaptive Liquid Glass & GPU Tier': 'Adaptive Liquid Glass & GPU Tier',
    'Auto-detected hardware tier': 'Auto-detected hardware tier',
    'Theme': 'Theme',
    'Color scheme & contrast preferences': 'Color scheme & contrast preferences',
    'Account & Firestore Sync': 'Account & Firestore Sync',
    'Signed in as': 'Signed in as',
    'Sign Out': 'Sign Out',
    'Sign in to sync watchlists, theory weights, alerts, and journaled setups to Firestore.': 'Sign in to sync watchlists, theory weights, alerts, and journaled setups to Firestore.',
    // AuthModal
    'Sign In to Terminal': 'Sign In to Terminal',
    'Create Terminal Account': 'Create Terminal Account',
    'Reset Password': 'Reset Password',
    'Sign In': 'Sign In',
    'Create Account': 'Create Account',
    'Send Reset Link': 'Send Reset Link',
    'Back to Sign In': 'Back to Sign In',
    'Need an account? Sign up': 'Need an account? Sign up',
    'Forgot password?': 'Forgot password?',
    // ScannerTable headers
    'Pair': 'Pair',
    'Price': 'Price',
    '24h %': '24h %',
    '24h Vol': '24h Vol',
    'Regime': 'Regime',
    'Bias': 'Bias',
    'Confluence': 'Confluence',
    'Agree': 'Agree',
    'R:R': 'R:R',
    // Empty states
    'No setups match your current filters': 'No setups match your current filters',
    'Try lowering the minimum confluence score or clearing the symbol search.': 'Try lowering the minimum confluence score or clearing the symbol search.',
    'Relax Filters': 'Relax Filters',
    // Ad gate
    'Watch all 3 sponsored links below to unlock': 'Watch all 3 sponsored links below to unlock',
    'and all 60+ setups.': 'and all 60+ setups.',
    'Completed ✓': 'Completed ✓',
    'Open Ad →': 'Open Ad →',
    // Anti-inspect
    'F12': 'F12',
    'Ctrl+Shift+I': 'Ctrl+Shift+I',
    'Ctrl+Shift+J': 'Ctrl+Shift+J',
    'Ctrl+Shift+C': 'Ctrl+Shift+C',
    'Ctrl+U': 'Ctrl+U',
    'Ctrl+S': 'Ctrl+S',
    'Right click': 'Right click',
    // General
    'Not financial advice': 'Not financial advice',
  },
  si: {
    'CONFLUENCE TERMINAL': 'ක්‍රීඩියා මුද්‍රිත කටයුතු',
    'Scanner': 'සංක්‍රීණ',
    'Matrix': 'මැදිරුව',
    'Backtest Gate': 'පරමාණම ගණිතික',
    'Watchlist': 'සහිත ප්‍රවේශ',
    'Settings': 'වැඩි ගණිතික',
    '⌘K': 'Ctrl+K',
    'search': 'සහභාවිත',
    'Filter symbol...': 'පමණම ප්‍රවේශයක් සහභාවිත',
    'ALL': 'සංක්‍රම',
    'FUTURES': 'බත්‍යක්ෂවත්ව භාෂ්ණ',
    'SPOT': 'ස්ථාන්ත භාෂ්ණ',
    '15m': '15m',
    '1h': '1h',
    '4h': '4h',
    '1d': '1දවනය',
    'Universe': 'දේශප්‍රස්ථ්ක නිරූපණ',
    'Top Confluence': 'බලදී 76 ට්‍රේණිය',
    'Market Breadth': 'පස්තිදුර ආයතන',
    'Active Engine': 'පස්තිදුර පෙළ',
    'Pairs': 'දේශප්‍රස්ථ්ක අංක',
    'Signal': 'ස්ථානය',
    'Long': 'පොත',
    'Short': 'දූත්‍ර',
    'Confluence': 'ක්‍රීඩියා ගණිතික',
    'Agree': 'අරම්භ',
    'R:R': 'R:R',
    'Grade': 'ට්‍රේණිය',
    'WATCH': 'සහිත',
    'A+': 'A+',
    'A': 'A',
    'B': 'B',
    'AD Blocker Detected': 'අපගේ අඩවියෙකු භාෂ්ඨ කළේ',
    'Please disable your ad blocker': 'අපගේ 5ක් අඩවියේ සහභාවිත කරන්න භාෂ්ඨ කළේ',
    'I\'ve Disabled AdBlock · Refresh': 'අපගේ 5ක් අඩවියේ සහභාවිත නව කරන්න භාෂ්ඨ කළේ',
    'Go Pro · Contact': 'Go Pro · Contact',
    'Not financial advice. No accuracy claims can be proven without track record.': 'දර්ශක්ත නිවැරදි නිර්මශ්න නිර්මවේද්‍ර නැතිකමක් නැත්තට නැහැ',
    'Ad Blocker Detected': 'අපගේ 5ක් 5අඩවියේ සහභාවිත කරන්න භාෂ්ඨ කළේ',
    'I\'ve Disabled AdBlock · Refresh': 'අපගේ 5ක් 5අඩවියේ සහභාවිත නව කරන්න භාෂ්ඨ කළේ',
    // SettingsView (Sinhala)
    'Adaptive Liquid Glass & GPU Tier': 'අප්‍රේල් ඇතුවට පෙන්න සැකසුම්',
    'Auto-detected hardware tier': 'අප්‍රේල් සම්පිත්තීන් පස්සෙ පුවත් උදව්තිය',
    'Theme': 'උපාධිපති කිරීම',
    'Color scheme & contrast preferences': 'උපාධිපති ක්රියාගේ ස්වභාවික සහ දුක්කව්ම',
    'Account & Firestore Sync': 'අංග සහ Firestore සහනින්ම පස්සු කරන්න',
    'Signed in as': 'ක්‍රීඩිමේ ස්ථානයක්',
    'Sign Out': 'වංගී නිර්මශ්න',
    'Sign in to sync watchlists, theory weights, alerts, and journaled setups to Firestore.': 'Firestone සම්පූර්ණ සහ ඉඳොම් සැරුදුව කිරීම',
    // AuthModal (Sinhala)
    'Sign In to Terminal': 'ක්‍රීඩියා මුද්‍රිත දේශිව්කාලීන දැක්වීම',
    'Create Terminal Account': 'ක්‍රීඩියා මුද්‍රිත දේශිව්කාලීන උපාධිපති කරන්න',
    'Reset Password': 'මුද්‍රිත කොන්න කරන්න',
    'Sign In': 'ක්‍රීඩිමේ දේශිව්කාලීන දැක්වීම',
    'Create Account': 'ක්‍රීඩියා මුද්‍රිත දේශිව්කාලීන උපාධිපති කරන්න',
    'Send Reset Link': 'Reset Password කිරීම',
    'Sign In': 'Sign In',
    'Create Account': 'Create Account',
    'Send Reset Link': 'Send Reset Link',
    'Back to Sign In': 'Back to Sign In',
    'Need an account? Sign up': 'Need an account? Sign up',
    'Forgot password?': 'Forgot password?',
    // ScannerTable headers (Sinhala)
    'Pair': 'දේශප්‍රස්ථ්ක අංක',
    'Price': 'නිර්මවේද්‍ර නිවස',
    '24h %': '24h %',
    '24h Vol': '24h වයුරු',
    'Regime': 'නිරත්නත්ව ආයතන',
    'Bias': 'අංශ',
    'Confluence': '76 ට්‍රේණිය',
    'Agree': 'අරම්භ',
    'R:R': 'R:R',
    'Grade': 'ට්‍රේණිය',
    'WATCH': 'සහිත',
    'A+': 'A+',
    'A': 'A',
    'B': 'B',
    'AD Blocker Detected': 'අපගේ 5ක් 5අඩවියේ සහභාවිත කරන්න සැඟැමුව',
    // Empty states
    'No setups match your current filters': 'අපහස්වීමේ කොටස් නැත් සහිත භව භෞත්කරණය නැත',
    'Try lowering the minimum confluence score or clearing the symbol search.': 'පමණක් උත්ෂණ දිනයක් එළුම සම්පූර්ණ පමණම ප්‍රවේශය එකතු කරන්න භෞත්කරණය නැත',
    'Relax Filters': 'සංස්ක්තික ක්‍රමට එසේ',
    // Ad gate (Sinhala)
    'Watch all 3 sponsored links below to unlock': 'පස්තිරිය සහ 3 ස්ථාන පැරණි පෙළ සහභාවිත කරන්න',
    'and all 60+ setups.': '60අත් සහ 60සහනින්ම භෞත්කරණය',
    'Completed ✓': 'සුළු කරන්න ✓',
    'Open Ad →': 'පස්තිරිය සහ පෙරකිරීම සහ පෙළ සහභාවිත නව කරන්න',
    // General Sinhala
    'Not financial advice': 'දර්ශක්ත නිවැරදි නිර්මශ්න නිර්මවේද්‍ර නැත',
  },
  ta: {
    'CONFLUENCE TERMINAL': 'கைலாவு அவலயம்',
    'Scanner': 'தேர்தல்',
    'Matrix': 'மատ்ரிக்ஸ்',
    'Backtest Gate': 'போத்திரிக்கை செ comparative',
    'Watchlist': 'வஞ்ச 曲目',
    'Settings': 'அட்டettings',
    '⌘K': 'Ctrl+K',
    'search': 'தேடல்',
    'Filter symbol...': 'ச.stroke  Sri lanka ...  tamil ...',
    'ALL': 'அஎலாம்',
    'FUTURES': 'ஆடி வேரடை',
    'SPOT': 'தச mercato ... ',
    '15m': '15m',
    '1h': '1h',
    '4h': '4h',
    '1d': '1d',
    'Universe': 'பெிரமை universe ...',
    'Top Confluence': 'பைந்த 76 тра...',
    'Market Breadth': 'சுவ.prints ...',
    'Active Engine': 'சشل aktif ...',
    'Pairs': 'ஒுமikt...',
    'Signal': 'அலொர ',
    'Long': 'லொング',
    'Short': 'Short',
    'Confluence': '76 тра...',
    'Agree': 'அகuerdo ...',
    'R:R': 'R:R',
    'Grade': 'Grades ...',
    'WATCH': 'WATCH',
    'A+': 'A+',
    'A': 'A',
    'B': 'B',
    'AD Blocker Detected': 'அட்بلாக்கர் கண்டetect ...',
    'Please disable your ad blocker': 'ஒ mistake 404 ... please disable ...',
    'I\'ve Disabled AdBlock · Refresh': 'I\'ve Disabled AdBlock · Refresh',
    // etc.
    // (Tamil translations would continue similarly)
  },
};

const LanguageContext = createContext<{
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}>({
  language: defaultLanguage,
  setLanguage: () => {},
  t: (key) => key,
});

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>(defaultLanguage);

  useEffect(() => {
    const stored = localStorage.getItem('agt-language');
    if (stored) {
      setLanguage(stored as Language);
    }
    localStorage.setItem('agt-language', language);
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: (key: string) => translations[language][key] || key }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const { t } = useLanguage();
  return t;
}
