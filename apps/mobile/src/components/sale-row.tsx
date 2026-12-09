import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { SaleRow } from '@/api/history';
import { StatusBadge } from '@/components/status-badge';
import { formatMXN, spokenMXN } from '@/domain/money';
import { saleStatusPresentation } from '@/domain/sale-status';
import { fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';
import { useLargeText } from '@/theme/use-large-text';

const timeFormatter = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'America/Mexico_City',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});

const ROW_AMOUNT_MIN_SCALE = 0.5;

type SaleRowItemProps = {
  testID: string;
  statusTestID: string;
  amountTestID: string;
  row: SaleRow;
  onOpen: (id: string) => void;
};

export const SaleRowItem = ({
  testID,
  statusTestID,
  amountTestID,
  row,
  onOpen,
}: SaleRowItemProps) => {
  const colors = useColors();
  const largeText = useLargeText();
  const open = () => onOpen(row.id);
  const when = timeFormatter.format(new Date(row.createdAt));
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${spokenMXN(row.amountCents)}, ${saleStatusPresentation(row.status).label}, ${when}`}
      onPress={open}
      style={[
        styles.row,
        largeText ? styles.stacked : styles.inline,
        { borderColor: colors.border, backgroundColor: colors.surface },
      ]}
    >
      <View style={largeText ? styles.stackedText : styles.rowText}>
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
        <Text
          maxFontSizeMultiplier={textScale.body}
          style={[styles.meta, { color: colors.textSecondary }]}
        >
          {`${row.concept ?? row.reference} · ${when}`}
        </Text>
      </View>
      <StatusBadge testID={statusTestID} status={row.status} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space[12],
    gap: space[12],
  },
  inline: { flexDirection: 'row', alignItems: 'center' },
  stacked: { flexDirection: 'column', alignItems: 'flex-start' },
  stackedText: { alignSelf: 'stretch', gap: space[4] },
  rowText: { flex: 1, gap: space[4] },
  amount: { fontFamily: fonts.semibold, fontSize: 17, fontVariant: ['tabular-nums'] },
  meta: { fontFamily: fonts.regular, fontSize: 15 },
});
