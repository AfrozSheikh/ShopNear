'use client';

import React, { createContext, useContext, useMemo, ReactNode } from 'react';

interface ThemeContextType {
  theme: string;
  isDark: boolean;
  setTheme: (theme: string) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const value = useMemo(() => ({
    theme: 'light',
    isDark: false,
    setTheme: () => {},
    toggleTheme: () => {},
  }), []);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within a ThemeProvider');
  return context;
};

