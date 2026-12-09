import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { DayTotal, PeriodSummary } from '@/api/summary';
import { type PeriodKind, periodLabel } from '@/domain/calendar-date';
import { formatMXN, spokenMXN } from '@/domain/money';
import { toReceivedSummary } from '@/domain/summary-view';
import { fonts, radius, space, textScale, touchTarget } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

type PeriodOption = { kind: PeriodKind; label: string };

export const periodOptions: PeriodOption[] = [
  { kind: 'day', label: 'Día' },
  { kind: 'week', label: 'Semana' },
  { kind: 'month', label: 'Mes' },
];

const timezoneNames = new Map([['America/Mexico_City', 'Horario de Ciudad de México']]);

const PeriodTab = ({
  option,
  selected,
  onSelect,
}: {
  option: PeriodOption;
  selected: boolean;
  onSelect: (kind: PeriodKind) => void;
}) => {
  const colors = useColors();
  const select = () => onSelect(option.kind);
  return (
    <Pressable
      testID={`summary-period-${option.kind}`}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={select}
      style={[
        styles.tab,
        { borderColor: colors.brand, backgroundColor: selected ? colors.brand : 'transparent' },
      ]}
    >
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.tabLabel, { color: selected ? colors.onBrand : colors.brand }]}
      >
        {option.label}
      </Text>
    </Pressable>
  );
};

export const PeriodTabs = ({
  selected,
  onSelect,
}: {
  selected: PeriodKind;
  onSelect: (kind: PeriodKind) => void;
}) => (
  <View accessibilityRole="tablist" style={styles.tabs}>
    {periodOptions.map((option) => (
      <PeriodTab
        key={option.kind}
        option={option}
        selected={option.kind === selected}
        onSelect={onSelect}
      />
    ))}
  </View>
);

const receptionDatedLine = (count: number): string =>
  count === 1
    ? '1 transferencia fechada por la hora de recepción porque el banco no informó la hora de pago.'
    : `${count} transferencias fechadas por la hora de recepción porque el banco no informó la hora de pago.`;

export const SummaryTotals = ({ summary }: { summary: PeriodSummary }) => {
  const colors = useColors();
  const view = toReceivedSummary(summary.counts);
  const secondary = [styles.body, { color: colors.textSecondary }];
  return (
    <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.surface }]}>
      <Text
        testID="summary-period"
        accessibilityRole="header"
        maxFontSizeMultiplier={textScale.body}
        style={[styles.period, { color: colors.textPrimary }]}
      >
        {periodLabel(summary.period, summary.start, summary.end)}
      </Text>
      <Text testID="summary-timezone" maxFontSizeMultiplier={textScale.body} style={secondary}>
        {timezoneNames.get(summary.timezone) ?? summary.timezone}
      </Text>
      <Text maxFontSizeMultiplier={textScale.body} style={secondary}>
        {view.title}
      </Text>
      <Text
        testID="summary-received"
        accessibilityLabel={`Recibido ${spokenMXN(summary.counts.received_amount_cents)}`}
        maxFontSizeMultiplier={textScale.display}
        style={[styles.amount, { color: colors.textPrimary }]}
      >
        {view.amount}
      </Text>
      <Text testID="summary-transfers" maxFontSizeMultiplier={textScale.body} style={secondary}>
        {view.transfers}
      </Text>
      <Text testID="summary-covered" maxFontSizeMultiplier={textScale.body} style={secondary}>
        {view.coveredSales}
      </Text>
      {view.attention === null ? null : (
        <Text
          testID="summary-attention"
          maxFontSizeMultiplier={textScale.body}
          style={[styles.body, { color: colors.warning }]}
        >
          {view.attention}
        </Text>
      )}
      {summary.counts.transfer_count === 0 ? (
        <Text testID="summary-empty" maxFontSizeMultiplier={textScale.body} style={secondary}>
          No hubo pagos recibidos en este periodo.
        </Text>
      ) : null}
      {summary.receptionDatedTransfers > 0 ? (
        <Text
          testID="summary-reception-dated"
          maxFontSizeMultiplier={textScale.body}
          style={secondary}
        >
          {receptionDatedLine(summary.receptionDatedTransfers)}
        </Text>
      ) : null}
    </View>
  );
};

const DayRow = ({ day }: { day: DayTotal }) => {
  const colors = useColors();
  const label = periodLabel('day', day.date, day.date);
  return (
    <View
      testID={`summary-day-${day.date}`}
      accessible
      accessibilityLabel={`${label}, ${spokenMXN(day.receivedCents)}`}
      style={[styles.dayRow, { borderColor: colors.border }]}
    >
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.dayLabel, { color: colors.textPrimary }]}
      >
        {label}
      </Text>
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.dayAmount, { color: colors.textPrimary }]}
      >
        {formatMXN(day.receivedCents)}
      </Text>
    </View>
  );
};

export const DayList = ({ days }: { days: DayTotal[] }) => (
  <View testID="summary-days">
    {days.map((day) => (
      <DayRow key={day.date} day={day} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: space[8] },
  tab: {
    minHeight: touchTarget,
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: space[16],
    justifyContent: 'center',
  },
  tabLabel: { fontFamily: fonts.semibold, fontSize: 15 },
  card: { borderWidth: 1, borderRadius: radius.md, padding: space[16], gap: space[8] },
  period: { fontFamily: fonts.semibold, fontSize: 20 },
  amount: { fontFamily: fonts.bold, fontSize: 34, fontVariant: ['tabular-nums'] },
  body: { fontFamily: fonts.regular, fontSize: 15 },
  dayRow: {
    minHeight: 44,
    borderBottomWidth: 1,
    paddingVertical: space[8],
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
  },
  dayLabel: { fontFamily: fonts.regular, fontSize: 15, flexShrink: 1 },
  dayAmount: { fontFamily: fonts.semibold, fontSize: 15, fontVariant: ['tabular-nums'] },
});
