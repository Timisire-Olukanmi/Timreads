import React, { createContext, useContext, useEffect, useState } from 'react';

type ThemeMode = 'light' | 'dark';
type CustomTheme = 'default' | 'midnight' | 'forest';

interface ThemeContextType {
  mode: ThemeMode;
  theme: CustomTheme;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  setTheme: (theme: CustomTheme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('theme-mode');
    return (saved as ThemeMode) || 'dark';
  });
  
  const [theme, setThemeState] = useState<CustomTheme>(() => {
    const saved = localStorage.getItem('custom-theme');
    return (saved as CustomTheme) || 'default';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    
    // Handle Light/Dark Mode
    root.classList.remove('light', 'dark');
    root.classList.add(mode);
    localStorage.setItem('theme-mode', mode);

    // Handle Custom Themes
    root.classList.remove('theme-midnight', 'theme-forest');
    if (theme !== 'default') {
      root.classList.add(`theme-${theme}`);
    }
    localStorage.setItem('custom-theme', theme);
  }, [mode, theme]);

  const setMode = (m: ThemeMode) => setModeState(m);
  const toggleMode = () => setModeState(prev => prev === 'light' ? 'dark' : 'light');
  const setTheme = (t: CustomTheme) => setThemeState(t);

  return (
    <ThemeContext.Provider value={{ mode, theme, setMode, toggleMode, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
