import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  getHappiMeLocale,
  type HappiMeLocaleBundle,
  type LanguageCode,
} from './happimeContent';

export const LANGUAGE_STORAGE_KEY = 'happime_language_v1';

interface LanguageContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  toggleLanguage: () => void;
  locale: HappiMeLocaleBundle;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: () => undefined,
  toggleLanguage: () => undefined,
  locale: getHappiMeLocale('en'),
});

function loadInitialLanguage(): LanguageCode {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored === 'en' || stored === 'hi') {
      return stored;
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(() =>
    typeof window !== 'undefined' ? loadInitialLanguage() : 'en',
  );

  const setLanguage = useCallback((next: LanguageCode) => {
    setLanguageState((prev) => (prev === next ? prev : next));
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'en' ? 'hi' : 'en'));
  }, []);

  const locale = useMemo(() => getHappiMeLocale(language), [language]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore storage errors
    }

    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale.htmlLang;
      document.documentElement.dataset.lang = language;
    }

    // Recalculate cached section/anchor positions on the next frame without resetting scroll,
    // selected product, cart state, or reloading 3D models.
    const rafId = window.requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [language, locale.htmlLang]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
      locale,
    }),
    [language, setLanguage, toggleLanguage, locale],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useHappiMeLocale(): LanguageContextValue {
  return useContext(LanguageContext);
}
