import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

export const DemoBanner = () => {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View
      testID="demo-banner"
      accessible
      accessibilityRole="header"
      style={[
        styles.banner,
        { backgroundColor: colors.warning, paddingTop: insets.top + space[4] },
      ]}
    >
      <Text maxFontSizeMultiplier={textScale.body} style={[styles.label, { color: colors.canvas }]}>
        Modo demostración · datos simulados, sin dinero real
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: { paddingHorizontal: space[16], paddingBottom: space[4] },
  label: { fontFamily: fonts.semibold, fontSize: 13, textAlign: 'center' },
});
