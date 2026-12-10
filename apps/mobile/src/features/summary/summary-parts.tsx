import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { DayTotal, PeriodSummary } from '@/api/summary';
import { type PeriodKind, periodLabel } from '@/domain/calendar-date';
import { formatMXN, spokenMXN } from '@/domain/money';
import { toReceivedSummary } from '@/domain/summary-view';
import { brandSurface, fonts, radius, space, textScale, touchTarget } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';
import { useLargeText } from '@/theme/use-large-text';

type PeriodOption = { kind: PeriodKind; label: string };

export const periodOptions: PeriodOption[] = [
  { kind: 'day', label: 'Día' },
  { kind: 'week', label: 'Semana' },
  { kind: 'month', label: 'Mes' },
];

const HERO_AMOUNT_MIN_SCALE = 0.4;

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
  const select = () => onSelect(option.kind);
  return (
    <Pressable
      testID={`summary-period-${option.kind}`}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={select}
      style={[styles.tab, selected ? styles.tabSelected : null]}
    >
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.tabLabel, selected ? styles.tabLabelSelected : null]}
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
}) => {
  const largeText = useLargeText();
  return (
    <View
      testID="summary-periods"
      accessibilityRole="tablist"
      style={[styles.tabs, largeText ? styles.tabsStacked : null]}
    >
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
};

const receptionDatedLine = (count: number): string =>
  count === 1
    ? '1 transferencia fechada por la hora de recepción porque el banco no informó la hora de pago.'
    : `${count} transferencias fechadas por la hora de recepción porque el banco no informó la hora de pago.`;

export const SummaryHero = ({ summary }: { summary: PeriodSummary }) => {
  const view = toReceivedSummary(summary.counts);
  return (
    <View style={styles.hero}>
      <Text
        testID="summary-period"
        accessibilityRole="header"
        maxFontSizeMultiplier={textScale.body}
        style={styles.heroPeriod}
      >
        {periodLabel(summary.period, summary.start, summary.end)}
      </Text>
      <Text maxFontSizeMultiplier={textScale.body} style={styles.heroNote}>
        {view.title}
      </Text>
      <Text
        testID="summary-received"
        accessibilityLabel={`Recibido ${spokenMXN(summary.counts.received_amount_cents)}`}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={HERO_AMOUNT_MIN_SCALE}
        maxFontSizeMultiplier={textScale.display}
        style={styles.heroAmount}
      >
        {view.amount}
      </Text>
      <Text
        testID="summary-transfers"
        maxFontSizeMultiplier={textScale.body}
        style={styles.heroNote}
      >
        {view.transfers}
      </Text>
    </View>
  );
};

export const SummaryDetails = ({ summary }: { summary: PeriodSummary }) => {
  const colors = useColors();
  const view = toReceivedSummary(summary.counts);
  const secondary = [styles.body, { color: colors.textSecondary }];
  return (
    <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.surface }]}>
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
      <Text testID="summary-timezone" maxFontSizeMultiplier={textScale.body} style={secondary}>
        {timezoneNames.get(summary.timezone) ?? summary.timezone}
      </Text>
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
  tabs: {
    flexDirection: 'row',
    padding: space[4],
    gap: space[4],
    borderRadius: radius.pill,
    backgroundColor: brandSurface.track,
  },
  tab: {
    flex: 1,
    minHeight: touchTarget,
    borderRadius: radius.pill,
    paddingHorizontal: space[8],
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsStacked: { flexDirection: 'column', borderRadius: radius.lg },
  tabSelected: { backgroundColor: brandSurface.text },
  tabLabel: { fontFamily: fonts.semibold, fontSize: 16, color: brandSurface.text },
  tabLabelSelected: { color: brandSurface.background },
  hero: { gap: space[4], paddingTop: space[16] },
  heroPeriod: { fontFamily: fonts.semibold, fontSize: 17, color: brandSurface.text },
  heroNote: { fontFamily: fonts.regular, fontSize: 15, color: brandSurface.text },
  heroAmount: {
    fontFamily: fonts.bold,
    fontSize: 40,
    fontVariant: ['tabular-nums'],
    color: brandSurface.text,
  },
  card: { borderWidth: 1, borderRadius: radius.md, padding: space[16], gap: space[8] },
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
