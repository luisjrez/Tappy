import { Host, Picker } from '@expo/ui';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { SaleRow } from '@/api/history';
import { AppButton } from '@/components/app-button';
import { BrandBand } from '@/components/brand-band';
import { SaleRowItem } from '@/components/sale-row';
import { type DayGroup, dayHeading, groupByDay } from '@/domain/history-days';
import { formatMXN, spokenMXN } from '@/domain/money';
import type { Remote } from '@/lib/remote';
import { brandSurface, fonts, space, textScale, touchTarget } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';
import { useLargeText } from '@/theme/use-large-text';

export type Filter = { key: string; label: string; status: string | null };

export const filters: Filter[] = [
  { key: 'all', label: 'Todos', status: null },
  { key: 'open', label: 'Pendientes', status: 'open' },
  { key: 'paid', label: 'Pagados', status: 'paid' },
  { key: 'review', label: 'En revisión', status: 'review' },
];

const FilterMenu = ({
  filterKey,
  onSelect,
}: {
  filterKey: string;
  onSelect: (key: string) => void;
}) => {
  const largeText = useLargeText();
  return (
    <View
      testID="history-filter-row"
      style={[styles.menuRow, largeText ? styles.menuRowStacked : null]}
    >
      <Text maxFontSizeMultiplier={textScale.body} style={styles.menuLabel}>
        Mostrar
      </Text>
      <Host matchContents colorScheme="dark" seedColor={brandSurface.text}>
        <Picker
          testID="history-filter"
          accessibilityLabel="Filtrar cobros"
          selectedValue={filterKey}
          onValueChange={onSelect}
        >
          {filters.map((option) => (
            <Picker.Item key={option.key} label={option.label} value={option.key} />
          ))}
        </Picker>
      </Host>
    </View>
  );
};

type DaySectionProps = {
  group: DayGroup<SaleRow>;
  today: string;
  receivedCents: number | undefined;
  onOpen: (saleId: string) => void;
};

const DaySection = ({ group, today, receivedCents, onOpen }: DaySectionProps) => {
  const colors = useColors();
  return (
    <View testID={`history-day-${group.date}`} style={styles.section}>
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
    <ScrollView testID="history-screen" style={{ backgroundColor: colors.canvas }}>
      <BrandBand>
        <FilterMenu filterKey={filterKey} onSelect={onSelectFilter} />
      </BrandBand>
      <View style={styles.content}>
        {state.kind === 'loading' ? (
          <ActivityIndicator testID="history-loading" color={colors.brand} />
        ) : null}
        {state.kind === 'error' ? (
          <View testID="history-error" style={styles.section}>
            <Text
              maxFontSizeMultiplier={textScale.body}
              style={[styles.meta, { color: colors.textSecondary }]}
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
            style={[styles.meta, { color: colors.textSecondary }]}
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
          <AppButton
            testID="history-load-more"
            label={more === 'loading' ? 'Cargando…' : 'Ver más cobros'}
            variant="secondary"
            onPress={onLoadMore}
            disabled={more === 'loading'}
          />
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: space[24], gap: space[24] },
  section: { gap: space[12] },
  menuRow: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[12],
  },
  menuRowStacked: { flexDirection: 'column', alignItems: 'flex-start' },
  menuLabel: { fontFamily: fonts.medium, fontSize: 17, color: brandSurface.text },
  dayHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: space[12],
  },
  dayHeading: { fontFamily: fonts.bold, fontSize: 20 },
  meta: { fontFamily: fonts.regular, fontSize: 15 },
});
