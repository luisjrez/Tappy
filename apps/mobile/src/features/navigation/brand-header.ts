import { brandSurface, fonts } from '@/theme/tokens';

export const brandHeader = {
  headerTintColor: brandSurface.text,
  headerStyle: { backgroundColor: brandSurface.background },
  headerShadowVisible: false,
};

export const brandScreen = { ...brandHeader, statusBarStyle: 'light' } as const;

export const brandLargeScreen = {
  ...brandScreen,
  headerLargeTitle: true,
  headerLargeStyle: { backgroundColor: brandSurface.background },
  headerLargeTitleShadowVisible: false,
  headerLargeTitleStyle: { fontFamily: fonts.bold, color: brandSurface.text },
} as const;
