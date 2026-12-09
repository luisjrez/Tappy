import { useColorScheme } from 'react-native';

import { type ColorTokens, darkColors, lightColors } from './tokens';

export const useColors = (): ColorTokens =>
  useColorScheme() === 'dark' ? darkColors : lightColors;
