import { useCallback, useEffect, useState } from 'react';

export const THEMES = [
  { id: 'dark', label: '精致深色', description: '沉稳、低饱和' },
  { id: 'light', label: '现代浅色', description: '明亮、清晰' },
  { id: 'gaming', label: '游戏娱乐风', description: '鲜明、有氛围' },
] as const;

export type Theme = (typeof THEMES)[number]['id'];

const STORAGE_KEY = 'chronorail_theme';

const isTheme = (value: string | null): value is Theme =>
  value === 'dark' || value === 'light' || value === 'gaming';

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return isTheme(saved) ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme === 'light' ? 'light' : 'dark';
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // The theme still applies when storage is unavailable.
    }
  }, [theme]);

  const selectTheme = useCallback((next: Theme) => setTheme(next), []);

  return { theme, setTheme: selectTheme };
}
