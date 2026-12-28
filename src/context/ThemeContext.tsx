import React, { createContext, useContext, useEffect, useState } from 'react';
import { STORAGE_THEME_KEY } from '../data/catalog';

interface ThemeContextValue {
  isLight: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  isLight: false,
  toggleTheme: () => undefined,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isLight, setIsLight] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_THEME_KEY) === 'light';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', !isLight);
    root.dataset.theme = isLight ? 'light' : 'dark';
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, isLight ? 'light' : 'dark');
    } catch {
      // Ignore storage failures in sandboxed frames
    }
  }, [isLight]);

  const toggleTheme = () => setIsLight((prev) => !prev);

  return (
    <ThemeContext.Provider value={{ isLight, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
