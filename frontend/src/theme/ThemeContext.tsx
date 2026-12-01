import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

export type ThemeMode = 'light' | 'dark';

interface AuroraState {
  id: number;
  direction: 'to-dark' | 'to-light';
}

interface ThemeContextValue {
  theme: ThemeMode;
  isTransitioning: boolean;
  toggleTheme: () => void;
}

const THEME_STORAGE_KEY = 'talentscreen_theme';
const ThemeContext = createContext<ThemeContextValue | null>(null);

function detectInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage restriction
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(detectInitialTheme);
  const [aurora, setAurora] = useState<AuroraState | null>(null);
  const swapTimerRef = useRef<number | null>(null);
  const endTimerRef = useRef<number | null>(null);

  // Apply uniform data-theme and Bootstrap 5 data-bs-theme attributes
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.bsTheme = theme;
  }, [theme]);

  // Sense browser/OS theme changes live when user has not explicitly pinned a theme
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = (event: MediaQueryListEvent) => {
      try {
        const saved = localStorage.getItem(THEME_STORAGE_KEY);
        if (saved === 'light' || saved === 'dark') return;
      } catch {
        // Ignore storage error
      }
      setTheme(event.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', onSystemChange);
    return () => mq.removeEventListener('change', onSystemChange);
  }, []);

  useEffect(() => {
    return () => {
      if (swapTimerRef.current) window.clearTimeout(swapTimerRef.current);
      if (endTimerRef.current) window.clearTimeout(endTimerRef.current);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    if (swapTimerRef.current) window.clearTimeout(swapTimerRef.current);
    if (endTimerRef.current) window.clearTimeout(endTimerRef.current);

    const nextTheme: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    const direction = nextTheme === 'dark' ? 'to-dark' : 'to-light';

    setAurora({ id: Date.now(), direction });

    // Switch DOM theme beneath peak Aurora luminosity at 170ms for a swift, organic dissolve
    swapTimerRef.current = window.setTimeout(() => {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      } catch {
        // Ignore storage restriction
      }
      setTheme(nextTheme);
    }, 170);

    // Unmount overlay cleanly after the 500ms swift Aurora transition finishes
    endTimerRef.current = window.setTimeout(() => {
      setAurora(null);
    }, 520);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, isTransitioning: aurora !== null, toggleTheme }}>
      {children}
      {aurora && (
        <div
          key={aurora.id}
          aria-hidden="true"
          className={`aurora-transition-overlay ${aurora.direction}`}
        >
          <div className="aurora-wave aurora-wave-primary" />
          <div className="aurora-wave aurora-wave-secondary" />
          <div className="aurora-trail" />
        </div>
      )}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
