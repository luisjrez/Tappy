import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { SaleRow } from '@/api/history';
import { AppButton } from '@/components/app-button';
import { BrandBand } from '@/components/brand-band';
import { SaleRowItem } from '@/components/sale-row';
import { type DayGroup, dayHeading, groupByDay } from '@/domain/history-days';
import { formatMXN, spokenMXN } from '@/domain/money';
import type { Remote } from '@/lib/remote';

import { FilterMenu } from './filter-menu';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

type DaySectionProps = {
  group: DayGroup<SaleRow>;
  today: string;
  receivedCents: number | undefined;
  onOpen: (saleId: string) => void;
};

const DaySection = ({ group, today, receivedCents, onOpen }: DaySectionProps) => {
  const colors = useColors();
  return (
    <View testID={`history-day-${group.date}`}>
      <View style={styles.dayHeader}>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={textScale.body}
          style={[styles.dayHeading, { color: colors.textPrimary }]}
        >
          {dayHeading(group.date, today)}
        </Text>
        {receivedCents === undefined ? null : (
          <Text
            testID={`history-day-received-${group.date}`}
            accessibilityLabel={`Recibido ese día ${spokenMXN(receivedCents)}`}
            maxFontSizeMultiplier={textScale.body}
            style={[styles.meta, { color: colors.textSecondary }]}
          >
            {`${formatMXN(receivedCents)} recibidos`}
          </Text>
        )}
      </View>
      {group.rows.map((row) => (
        <SaleRowItem
          key={row.id}
          testID={`history-row-${row.id}`}
          statusTestID={`history-status-${row.id}`}
          amountTestID={`history-amount-${row.id}`}
          row={row}
          moment="time"
          onOpen={onOpen}
        />
      ))}
    </View>
  );
};

export type MorePages = 'none' | 'available' | 'loading';

type HistoryListProps = {
  state: Remote<SaleRow[]>;
  filterKey: string;
  more: MorePages;
  today: string;
  receivedByDay: ReadonlyMap<string, number>;
  onSelectFilter: (key: string) => void;
  onLoadMore: () => void;
  onRetry: () => void;
  onOpen: (saleId: string) => void;
};

export const HistoryList = ({
  state,
  filterKey,
  more,
  today,
  receivedByDay,
  onSelectFilter,
  onLoadMore,
  onRetry,
  onOpen,
}: HistoryListProps) => {
  const colors = useColors();
  const rows = state.kind === 'ready' ? state.data : [];
  const days = groupByDay(rows);
  return (
    <ScrollView
      testID="history-screen"
      style={{ backgroundColor: colors.canvas }}
      contentInsetAdjustmentBehavior="never"
    >
      <BrandBand
        testID="history-band"
        title="Historial"
        accessory={<FilterMenu filterKey={filterKey} onSelect={onSelectFilter} />}
        underStatusBar
        gap={10}
        bottom={space[20]}
      />
      <View style={styles.content}>
        {state.kind === 'loading' ? (
          <ActivityIndicator testID="history-loading" color={colors.brand} />
        ) : null}
        {state.kind === 'error' ? (
          <View testID="history-error" style={styles.section}>
            <Text
              maxFontSizeMultiplier={textScale.body}
              style={[styles.note, { color: colors.textSecondary }]}
            >
              No pudimos cargar el historial. Revisa tu internet e intenta de nuevo.
            </Text>
            <AppButton
              testID="history-retry"
              label="Reintentar"
              variant="secondary"
              onPress={onRetry}
            />
          </View>
        ) : null}
        {state.kind === 'ready' && rows.length === 0 ? (
          <Text
            testID="history-empty"
            maxFontSizeMultiplier={textScale.body}
            style={[styles.note, { color: colors.textSecondary }]}
          >
            No hay cobros con este filtro.
          </Text>
        ) : null}
        {days.map((group) => (
          <DaySection
            key={group.date}
            group={group}
            today={today}
            receivedCents={receivedByDay.get(group.date)}
            onOpen={onOpen}
          />
        ))}
        {more === 'none' ? null : (
          <View style={styles.more}>
            <AppButton
              testID="history-load-more"
              label={more === 'loading' ? 'Cargando…' : 'Ver más cobros'}
              variant="secondary"
              onPress={onLoadMore}
              disabled={more === 'loading'}
            />
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: space[16],
    paddingHorizontal: space[20],
    paddingBottom: space[24],
    gap: 2,
  },
  section: { gap: space[12], paddingTop: space[12] },
  more: { paddingTop: space[16] },
  dayHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    columnGap: space[12],
    paddingTop: space[12],
    paddingBottom: space[4],
  },
  dayHeading: { fontFamily: fonts.bold, fontSize: 20 },
  meta: { fontFamily: fonts.medium, fontSize: 14 },
  note: { fontFamily: fonts.regular, fontSize: 15 },
});
