import { StyleSheet, Text, View } from 'react-native';

import { fonts, space } from '@/theme/tokens';

import { TappySymbol } from './tappy-symbol';

const sizes = {
  header: { symbol: 30, wordmark: 26 },
  hero: { symbol: 40, wordmark: 34 },
};

type TappyLogoProps = { testID?: string; color: string; size?: keyof typeof sizes };

export const TappyLogo = ({ testID, color, size = 'header' }: TappyLogoProps) => (
  <View testID={testID} accessible accessibilityLabel="Tappy" style={styles.logo}>
    <TappySymbol size={sizes[size].symbol} color={color} />
    <Text
      maxFontSizeMultiplier={1}
      style={[styles.wordmark, { color, fontSize: sizes[size].wordmark }]}
    >
      tappy
    </Text>
  </View>
);

const styles = StyleSheet.create({
  logo: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  wordmark: { fontFamily: fonts.extrabold, letterSpacing: -1.2 },
});
