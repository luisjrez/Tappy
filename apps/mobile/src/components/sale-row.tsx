import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { SaleRow } from '@/api/history';
import { AppIcon } from '@/components/app-icon';
import { statusSymbols, toneColor } from '@/components/status-badge';
import { businessTimeZone } from '@/domain/calendar-date';
import { formatMXN, spokenMXN } from '@/domain/money';
import { saleStatusPresentation } from '@/domain/sale-status';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';
import { useLargeText } from '@/theme/use-large-text';

export type RowMoment = 'time' | 'date' | 'date-time';

const formatters: Record<RowMoment, Intl.DateTimeFormat> = {
  time: new Intl.DateTimeFormat('es-MX', {
    timeZone: businessTimeZone,
    hour: 'numeric',
    minute: '2-digit',
  }),
  date: new Intl.DateTimeFormat('es-MX', {
    timeZone: businessTimeZone,
    day: 'numeric',
    month: 'short',
  }),
  'date-time': new Intl.DateTimeFormat('es-MX', {
    timeZone: businessTimeZone,
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }),
};

const ROW_AMOUNT_MIN_SCALE = 0.5;
const rowGap = 14;

type SaleRowItemProps = {
  testID: string;
  statusTestID: string;
  amountTestID: string;
  row: SaleRow;
  moment: RowMoment;
  last?: boolean;
  onOpen: (id: string) => void;
};

export const SaleRowItem = ({
  testID,
  statusTestID,
  amountTestID,
  row,
  moment,
  last = false,
  onOpen,
}: SaleRowItemProps) => {
  const colors = useColors();
  const largeText = useLargeText();
  const open = () => onOpen(row.id);
  const when = formatters[moment].format(new Date(row.createdAt));
  const presentation = saleStatusPresentation(row.status);
  const tone = toneColor(presentation.tone, colors);
  const metaColor = presentation.tone === 'success' ? colors.textSecondary : tone;
  const title = row.concept ?? row.reference;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${spokenMXN(row.amountCents)}, ${title}, ${presentation.label}, ${when}`}
      onPress={open}
      style={[
        styles.row,
        largeText ? styles.stacked : styles.inline,
        { borderColor: colors.border, borderBottomWidth: last ? 0 : 1 },
      ]}
    >
      <View style={largeText ? styles.stackedHead : styles.head}>
        <AppIcon
          testID={`${statusTestID}-icon`}
          name={statusSymbols[presentation.icon]}
          size={30}
          color={tone}
        />
        <View style={styles.texts}>
          <Text
            testID={`${statusTestID}-title`}
            numberOfLines={largeText ? undefined : 2}
            maxFontSizeMultiplier={textScale.body}
            style={[styles.title, { color: colors.textPrimary }]}
          >
            {title}
          </Text>
          <Text
            testID={statusTestID}
            maxFontSizeMultiplier={textScale.body}
            style={[styles.meta, { color: metaColor }]}
          >
            {`${presentation.label} · ${when}`}
          </Text>
        </View>
      </View>
      <View style={styles.trailing}>
        <Text
          testID={amountTestID}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={ROW_AMOUNT_MIN_SCALE}
          maxFontSizeMultiplier={textScale.body}
          style={[styles.amount, { color: colors.textPrimary }]}
        >
          {formatMXN(row.amountCents)}
        </Text>
        {largeText ? null : (
          <AppIcon name={'chevron-right'} size={20} color={colors.textSecondary} />
        )}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: { paddingVertical: space[12], gap: rowGap },
  inline: { flexDirection: 'row', alignItems: 'center' },
  stacked: { flexDirection: 'column', alignItems: 'flex-start' },
  head: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: rowGap },
  stackedHead: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: rowGap,
  },
  texts: { flex: 1, gap: 2 },
  trailing: { flexDirection: 'row', alignItems: 'center', gap: rowGap, flexShrink: 0 },
  title: { fontFamily: fonts.semibold, fontSize: 17 },
  meta: { fontFamily: fonts.medium, fontSize: 14 },
  amount: { fontFamily: fonts.bold, fontSize: 17, fontVariant: ['tabular-nums'] },
});
