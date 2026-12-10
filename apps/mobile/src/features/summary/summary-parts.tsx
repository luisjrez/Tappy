import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type { DayTotal, PeriodSummary } from '@/api/summary';
import { AppButton } from '@/components/app-button';
import { type PeriodKind, periodLabel, todayLabel } from '@/domain/calendar-date';
import { formatMXN, spokenMXN } from '@/domain/money';
import { toReceivedSummary } from '@/domain/summary-view';
import { brandSurface, fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';
import { useLargeText } from '@/theme/use-large-text';

type PeriodOption = { kind: PeriodKind; label: string };

export const periodOptions: PeriodOption[] = [
  { kind: 'day', label: 'Día' },
  { kind: 'week', label: 'Semana' },
  { kind: 'month', label: 'Mes' },
];

const HERO_AMOUNT_MIN_SCALE = 0.4;
const tabHitSlop = { top: 7, bottom: 7 };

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
      hitSlop={tabHitSlop}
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

const heroPeriod = (summary: PeriodSummary, current: boolean): string =>
  current && summary.period === 'day'
    ? todayLabel(summary.start)
    : periodLabel(summary.period, summary.start, summary.end);

const heroTransfers = (summary: PeriodSummary, current: boolean, transfers: string): string =>
  current && summary.counts.transfer_count === 0 ? 'Sin pagos todavía' : transfers;

type SummaryHeroProps = { summary: PeriodSummary; current: boolean };

export const SummaryHero = ({ summary, current }: SummaryHeroProps) => {
  const view = toReceivedSummary(summary.counts);
  return (
    <View style={styles.hero}>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={textScale.body}
        style={styles.heroLabel}
      >
        {`${view.title} · `}
        <Text testID="summary-period">{heroPeriod(summary, current)}</Text>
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
        style={styles.heroSub}
      >
        {heroTransfers(summary, current, view.transfers)}
      </Text>
    </View>
  );
};

export const isEmptySummary = (summary: PeriodSummary): boolean =>
  summary.counts.transfer_count === 0 && toReceivedSummary(summary.counts).attention === null;

const emptyStore = require('../../../assets/illustrations/empty-store.png');

type SummaryEmptyProps = { today: boolean; onStartCharge: () => void };

export const SummaryEmpty = ({ today, onStartCharge }: SummaryEmptyProps) => {
  const colors = useColors();
  return (
    <View style={styles.empty}>
      <View testID="summary-empty" accessible style={styles.emptyText}>
        <Image source={emptyStore} style={styles.emptyArt} />
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={textScale.display}
          style={[styles.emptyTitle, { color: colors.textPrimary }]}
        >
          {today ? 'Tu día apenas empieza' : 'Sin pagos en este periodo'}
        </Text>
        <Text
          maxFontSizeMultiplier={textScale.body}
          style={[styles.emptyMessage, { color: colors.textSecondary }]}
        >
          {today
            ? 'Aún no hay cobros recibidos hoy. En cuanto el banco confirme el primero, aparecerá aquí.'
            : 'No hubo pagos recibidos en este periodo.'}
        </Text>
      </View>
      {today ? (
        <View style={styles.emptyAction}>
          <AppButton testID="summary-start-charge" label="Hacer un cobro" onPress={onStartCharge} />
        </View>
      ) : null}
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
    minHeight: 40,
    padding: 3,
    borderRadius: 10,
    backgroundColor: brandSurface.fill,
  },
  tab: {
    flex: 1,
    minHeight: 34,
    borderRadius: radius.sm,
    paddingHorizontal: space[8],
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsStacked: { flexDirection: 'column' },
  tabSelected: { backgroundColor: brandSurface.text },
  tabLabel: { fontFamily: fonts.medium, fontSize: 16, color: brandSurface.text },
  tabLabelSelected: { fontFamily: fonts.bold, color: brandSurface.background },
  hero: { gap: space[4], paddingTop: 6 },
  heroLabel: { fontFamily: fonts.medium, fontSize: 16, color: brandSurface.muted },
  heroSub: { fontFamily: fonts.regular, fontSize: 16, color: brandSurface.muted },
  heroAmount: {
    fontFamily: fonts.bold,
    fontSize: 46,
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
    color: brandSurface.text,
  },
  empty: { alignItems: 'center', gap: 20, paddingTop: space[8], marginHorizontal: space[4] },
  emptyText: { alignItems: 'center', gap: 14 },
  emptyArt: { width: 240, height: 180 },
  emptyTitle: { fontFamily: fonts.bold, fontSize: 24, letterSpacing: -0.4, textAlign: 'center' },
  emptyMessage: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 25, textAlign: 'center' },
  emptyAction: { alignSelf: 'stretch' },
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
