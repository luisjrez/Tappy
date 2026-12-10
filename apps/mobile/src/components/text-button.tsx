import { Pressable, StyleSheet, Text } from 'react-native';

import { brandSurface, fonts, textScale } from '@/theme/tokens';

type TextButtonProps = { testID: string; label: string; onPress: () => void; color?: string };

export const TextButton = ({
  testID,
  label,
  onPress,
  color = brandSurface.text,
}: TextButtonProps) => (
  <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={styles.button}>
    <Text maxFontSizeMultiplier={textScale.body} style={[styles.label, { color }]}>
      {label}
    </Text>
  </Pressable>
);

const styles = StyleSheet.create({
  button: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.semibold, fontSize: 17, textAlign: 'center' },
});
