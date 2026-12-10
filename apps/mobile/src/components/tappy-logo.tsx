import { StyleSheet, Text, View } from 'react-native';

import { fonts, space } from '@/theme/tokens';

import { TappySymbol } from './tappy-symbol';

export const TappyLogo = ({ testID, color }: { testID?: string; color: string }) => (
  <View testID={testID} accessible accessibilityLabel="Tappy" style={styles.logo}>
    <TappySymbol size={30} color={color} />
    <Text maxFontSizeMultiplier={1} style={[styles.wordmark, { color }]}>
      tappy
    </Text>
  </View>
);

const styles = StyleSheet.create({
  logo: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  wordmark: { fontFamily: fonts.extrabold, fontSize: 26, letterSpacing: -1.2 },
});
