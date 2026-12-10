import { StyleSheet, Text, View } from 'react-native';

import { AppIcon, type IconName } from '@/components/app-icon';
import { type StatusIcon, type StatusTone, saleStatusPresentation } from '@/domain/sale-status';
import { type ColorTokens, fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

export const statusSymbols: Record<StatusIcon, IconName> = {
  pending: 'clock-3',
  received: 'circle-check',
  review: 'triangle-alert',
  unknown: 'circle-question-mark',
};

export const toneColor = (tone: StatusTone, colors: ColorTokens): string => {
  switch (tone) {
    case 'success':
      return colors.success;
    case 'warning':
      return colors.warning;
    case 'error':
      return colors.error;
    case 'neutral':
      return colors.textSecondary;
  }
};

export const StatusBadge = ({ testID, status }: { testID: string; status: string }) => {
  const colors = useColors();
  const presentation = saleStatusPresentation(status);
  const color = toneColor(presentation.tone, colors);
  return (
    <View testID={testID} style={[styles.badge, { borderColor: color }]} accessible>
      <AppIcon
        testID={`${testID}-icon`}
        name={statusSymbols[presentation.icon]}
        size={18}
        color={color}
      />
      <Text maxFontSizeMultiplier={textScale.body} style={[styles.label, { color }]}>
        {presentation.label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space[8],
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space[12],
    paddingVertical: space[4],
  },
  label: { fontFamily: fonts.semibold, fontSize: 15 },
});
