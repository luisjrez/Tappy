import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { SaleRow } from '@/api/history';
import { AppButton } from '@/components/app-button';
import { SaleRowItem } from '@/components/sale-row';
import type { Remote } from '@/lib/remote';
import { fonts, radius, space, textScale, touchTarget } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

export type Filter = { key: string; label: string; status: string | null };

export const filters: Filter[] = [
  { key: 'all', label: 'Todos', status: null },
  { key: 'open', label: 'Pendientes', status: 'open' },
  { key: 'paid', label: 'Pagados', status: 'paid' },
  { key: 'review', label: 'En revisión', status: 'review' },
];

const FilterChip = ({
  filter,
  selected,
  onSelect,
}: {
  filter: Filter;
  selected: boolean;
  onSelect: (filter: Filter) => void;
}) => {
  const colors = useColors();
  const select = () => onSelect(filter);
  return (
    <Pressable
      testID={`history-filter-${filter.key}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={select}
      style={[
        styles.chip,
        { borderColor: colors.brand, backgroundColor: selected ? colors.brand : 'transparent' },
      ]}
    >
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.chipLabel, { color: selected ? colors.onBrand : colors.brand }]}
      >
        {filter.label}
      </Text>
    </Pressable>
  );
};

export type MorePages = 'none' | 'available' | 'loading';

type HistoryListProps = {
  state: Remote<SaleRow[]>;
  filterKey: string;
  more: MorePages;
  onSelectFilter: (filter: Filter) => void;
  onLoadMore: () => void;
  onRetry: () => void;
  onOpen: (saleId: string) => void;
};

export const HistoryList = ({
  state,
  filterKey,
  more,
  onSelectFilter,
  onLoadMore,
  onRetry,
  onOpen,
}: HistoryListProps) => {
  const colors = useColors();
  const rows = state.kind === 'ready' ? state.data : [];
  return (
    <ScrollView
      testID="history-screen"
      style={{ backgroundColor: colors.canvas }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.filters}>
        {filters.map((option) => (
          <FilterChip
            key={option.key}
            filter={option}
            selected={option.key === filterKey}
            onSelect={onSelectFilter}
          />
        ))}
      </View>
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
      {rows.map((row) => (
        <SaleRowItem
          key={row.id}
          testID={`history-row-${row.id}`}
          statusTestID={`history-status-${row.id}`}
          amountTestID={`history-amount-${row.id}`}
          row={row}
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
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: space[24], gap: space[12] },
  section: { gap: space[12] },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: space[8] },
  chip: {
    minHeight: touchTarget,
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: space[16],
    justifyContent: 'center',
  },
  chipLabel: { fontFamily: fonts.semibold, fontSize: 15 },
  meta: { fontFamily: fonts.regular, fontSize: 15 },
});
