import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { brandSurface, space } from '@/theme/tokens';

export const BrandBand = ({ testID, children }: { testID?: string; children: ReactNode }) => (
  <View testID={testID} style={[styles.band, { backgroundColor: brandSurface.background }]}>
    {children}
  </View>
);

const styles = StyleSheet.create({
  band: {
    paddingHorizontal: space[24],
    paddingTop: space[8],
    paddingBottom: space[24],
    gap: space[8],
  },
});
