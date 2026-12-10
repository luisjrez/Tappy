export type ColorTokens = {
  canvas: string;
  surface: string;
  subtle: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  brand: string;
  brandTint: string;
  keypad: string;
  onBrand: string;
  success: string;
  warning: string;
  warningSurface: string;
  warningBorder: string;
  warningStrong: string;
  error: string;
  errorTint: string;
  focus: string;
  info: string;
  expiredHero: string;
  offlineHero: string;
  closeFill: string;
};

export const lightColors: ColorTokens = {
  canvas: '#FAFAF8',
  surface: '#FFFFFF',
  subtle: '#F2F4F0',
  textPrimary: '#19221D',
  textSecondary: '#47564D',
  border: '#D5DDD5',
  brand: '#185C46',
  brandTint: '#E6F1EA',
  keypad: '#D9DED8',
  onBrand: '#FFFFFF',
  success: '#236949',
  warning: '#77551B',
  warningSurface: '#F8EEDA',
  warningBorder: '#E9D3A6',
  warningStrong: '#5C4114',
  error: '#9A3737',
  errorTint: '#F7E6E4',
  focus: '#245DC7',
  info: '#245DC7',
  expiredHero: '#FBEFD9',
  offlineHero: '#E7EEF8',
  closeFill: 'rgba(255, 255, 255, 0.6)',
};

export const darkColors: ColorTokens = {
  canvas: '#111513',
  surface: '#1A201D',
  subtle: '#252C28',
  textPrimary: '#F4F7F3',
  textSecondary: '#C0CBC3',
  border: '#45524A',
  brand: '#9AE6C0',
  brandTint: '#1F3A2E',
  keypad: '#2A312D',
  onBrand: '#102018',
  success: '#8FE0B0',
  warning: '#F2D28A',
  warningSurface: '#33291A',
  warningBorder: '#5C4A2A',
  warningStrong: '#F2D28A',
  error: '#FFAAA3',
  errorTint: '#3A2222',
  focus: '#A9C6FF',
  info: '#A9C6FF',
  expiredHero: '#3A2F1C',
  offlineHero: '#1C2635',
  closeFill: 'rgba(255, 255, 255, 0.12)',
};

export const brandSurface = {
  background: '#185C46',
  text: '#FFFFFF',
  accent: '#9AE6C0',
  onAccent: '#102018',
  track: 'rgba(255, 255, 255, 0.16)',
  fill: 'rgba(255, 255, 255, 0.12)',
  muted: '#D9EFE4',
  idle: 'rgba(255, 255, 255, 0.33)',
};

export const pendingBadge = {
  background: '#F2D28A',
  icon: '#5C4114',
};

export const qrColors = {
  background: '#FFFFFF',
  foreground: '#000000',
};

export const textScale = {
  compact: 1.3,
  display: 1.5,
  body: 2,
};

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
};

export const space = { 4: 4, 8: 8, 12: 12, 16: 16, 20: 20, 24: 24, 32: 32, 48: 48 };

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 };

export const touchTarget = 48;
