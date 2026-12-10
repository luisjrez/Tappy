import { brandSurface } from '@/theme/tokens';

export const brandHeader = {
  headerTintColor: brandSurface.text,
  headerStyle: { backgroundColor: brandSurface.background },
  headerShadowVisible: false,
};

export const brandScreen = { ...brandHeader, statusBarStyle: 'light' } as const;
