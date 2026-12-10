import { StyleSheet, Text } from 'react-native';

import { formatMXN, spokenMXN } from '@/domain/money';
import { fonts, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

const LARGE_AMOUNT_MIN_SCALE = 0.4;

type AmountTextProps = {
  testID: string;
  cents: number;
  size?: 'display' | 'large' | 'regular';
  color?: string;
};

export const AmountText = ({ testID, cents, size = 'regular', color }: AmountTextProps) => {
  const colors = useColors();
  const headline = size !== 'regular';
  return (
    <Text
      testID={testID}
      accessibilityLabel={spokenMXN(cents)}
      numberOfLines={headline ? 1 : undefined}
      adjustsFontSizeToFit={headline}
      minimumFontScale={headline ? LARGE_AMOUNT_MIN_SCALE : undefined}
      maxFontSizeMultiplier={headline ? textScale.display : textScale.body}
      style={[styles[size], { color: color ?? colors.textPrimary }]}
    >
      {formatMXN(cents)}
    </Text>
  );
};

const styles = StyleSheet.create({
  display: {
    fontFamily: fonts.bold,
    fontSize: 48,
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
  large: {
    fontFamily: fonts.bold,
    fontSize: 46,
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
  },
  regular: { fontFamily: fonts.semibold, fontSize: 17, fontVariant: ['tabular-nums'] },
});
