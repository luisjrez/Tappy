import { StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { brandSurface, fonts, space, textScale } from '@/theme/tokens';

export const FilterPill = ({ label }: { label: string }) => (
  <View testID="history-filter-pill" style={[styles.pill, { backgroundColor: brandSurface.fill }]}>
    <AppIcon name="list-filter" size={18} color={brandSurface.text} />
    <Text maxFontSizeMultiplier={textScale.compact} style={styles.label}>
      {label}
    </Text>
    <AppIcon name="chevron-down" size={16} color={brandSurface.text} />
  </View>
);

const styles = StyleSheet.create({
  pill: {
    height: 44,
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space[16],
  },
  label: { fontFamily: fonts.semibold, fontSize: 16, color: brandSurface.text },
});
