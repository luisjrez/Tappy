import { Pressable, StyleSheet, Text } from 'react-native';

import { brandSurface, fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

export type AppButtonVariant = 'primary' | 'secondary' | 'onBrand' | 'inverse';

type AppButtonProps = {
  testID: string;
  label: string;
  onPress: () => void;
  variant?: AppButtonVariant;
  disabled?: boolean;
  accessibilityLabel?: string;
};

export const AppButton = ({
  testID,
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  accessibilityLabel,
}: AppButtonProps) => {
  const colors = useColors();
  const palettes: Record<AppButtonVariant, { background: string; border: string; text: string }> = {
    primary: { background: colors.brand, border: colors.brand, text: colors.onBrand },
    secondary: { background: 'transparent', border: colors.brand, text: colors.brand },
    onBrand: { background: 'transparent', border: brandSurface.text, text: brandSurface.text },
    inverse: {
      background: brandSurface.text,
      border: brandSurface.text,
      text: brandSurface.background,
    },
  };
  const palette = palettes[variant];
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        { backgroundColor: palette.background, borderColor: palette.border },
        disabled && styles.disabled,
      ]}
    >
      <Text maxFontSizeMultiplier={textScale.body} style={[styles.label, { color: palette.text }]}>
        {label}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    borderWidth: 1.5,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[16],
    paddingVertical: space[12],
  },
  disabled: { opacity: 0.5 },
  label: { fontFamily: fonts.semibold, fontSize: 17, textAlign: 'center' },
});
