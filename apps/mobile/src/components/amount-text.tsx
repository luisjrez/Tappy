import { StyleSheet, Text } from 'react-native';

import { formatMXN, spokenMXN } from '@/domain/money';
import { fonts, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

const LARGE_AMOUNT_MIN_SCALE = 0.4;

type AmountTextProps = {
  testID: string;
  cents: number;
  size?: 'large' | 'regular';
  color?: string;
};

export const AmountText = ({ testID, cents, size = 'regular', color }: AmountTextProps) => {
  const colors = useColors();
  return (
    <Text
      testID={testID}
      accessibilityLabel={spokenMXN(cents)}
      numberOfLines={size === 'large' ? 1 : undefined}
      adjustsFontSizeToFit={size === 'large'}
      minimumFontScale={size === 'large' ? LARGE_AMOUNT_MIN_SCALE : undefined}
      maxFontSizeMultiplier={size === 'large' ? textScale.display : textScale.body}
      style={[styles[size], { color: color ?? colors.textPrimary }]}
    >
      {formatMXN(cents)}
    </Text>
  );
};

const styles = StyleSheet.create({
  large: {
    fontFamily: fonts.bold,
    fontSize: 46,
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
  },
  regular: { fontFamily: fonts.semibold, fontSize: 17, fontVariant: ['tabular-nums'] },
});
