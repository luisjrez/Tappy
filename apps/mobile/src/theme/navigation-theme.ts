import { DarkTheme, DefaultTheme } from 'expo-router';

import { brandSurface } from './tokens';

export const navigationTheme = (scheme: 'light' | 'dark') => {
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  return { ...base, colors: { ...base.colors, background: brandSurface.background } };
};
