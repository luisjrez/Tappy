import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { SaleRow } from '@/api/history';
import { AppButton } from '@/components/app-button';
import { StatusBadge } from '@/components/status-badge';
import { formatMXN, spokenMXN } from '@/domain/money';
import { saleStatusPresentation } from '@/domain/sale-status';
import { RestoringScreen } from '@/features/session/session-status-screen';
import { useSession } from '@/session/session-context';
import { fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { uniqueRows, useHistory } from './queries';

type Filter = { key: string; label: string; status: string | null };

const filters: Filter[] = [
  { key: 'all', label: 'Todos', status: null },
  { key: 'open', label: 'Pendientes', status: 'open' },
  { key: 'paid', label: 'Pagados', status: 'paid' },
  { key: 'review', label: 'En revisión', status: 'review' },
];

const timeFormatter = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'America/Mexico_City',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});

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

const HistoryRow = ({ row, onOpen }: { row: SaleRow; onOpen: (id: string) => void }) => {
  const colors = useColors();
  const open = () => onOpen(row.id);
  const when = timeFormatter.format(new Date(row.createdAt));
  return (
    <Pressable
      testID={`history-row-${row.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${spokenMXN(row.amountCents)}, ${saleStatusPresentation(row.status).label}, ${when}`}
      onPress={open}
      style={[styles.row, { borderColor: colors.border, backgroundColor: colors.surface }]}
    >
      <View style={styles.rowText}>
        <Text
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
      <StatusBadge testID={`history-status-${row.id}`} status={row.status} />
    </Pressable>
  );
};

export const HistoryScreen = () => {
  const colors = useColors();
  const router = useRouter();
  const { merchantId } = useLocalSearchParams();
  const merchant = typeof merchantId === 'string' ? merchantId : '';
  const { state } = useSession();
  const [filter, setFilter] = useState<Filter>(filters[0]);
  const history = useHistory(merchant, filter.status);

  if (state.status === 'restoring') {
    return <RestoringScreen />;
  }
  if (state.status !== 'signed_in') {
    return <Redirect href="/" />;
  }

  const rows = history.data ? uniqueRows(history.data.pages) : [];
  const openSale = (saleId: string) =>
    router.push({ pathname: '/charge/[saleId]', params: { saleId } });
  const loadMore = () => {
    void history.fetchNextPage();
  };
  const retry = () => {
    void history.refetch();
  };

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
            selected={option.key === filter.key}
            onSelect={setFilter}
          />
        ))}
      </View>
      {history.isPending ? (
        <ActivityIndicator testID="history-loading" color={colors.brand} />
      ) : null}
      {history.isError && rows.length === 0 ? (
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
            onPress={retry}
          />
        </View>
      ) : null}
      {history.isSuccess && rows.length === 0 ? (
        <Text
          testID="history-empty"
          maxFontSizeMultiplier={textScale.body}
          style={[styles.meta, { color: colors.textSecondary }]}
        >
          No hay cobros con este filtro.
        </Text>
      ) : null}
      {rows.map((row) => (
        <HistoryRow key={row.id} row={row} onOpen={openSale} />
      ))}
      {history.hasNextPage ? (
        <AppButton
          testID="history-load-more"
          label={history.isFetchingNextPage ? 'Cargando…' : 'Ver más cobros'}
          variant="secondary"
          onPress={loadMore}
          disabled={history.isFetchingNextPage}
        />
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: space[24], gap: space[12] },
  section: { gap: space[12] },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: space[8] },
  chip: {
    minHeight: 44,
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: space[16],
    justifyContent: 'center',
  },
  chipLabel: { fontFamily: fonts.semibold, fontSize: 15 },
  row: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space[12],
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
  },
  rowText: { flex: 1, gap: space[4] },
  amount: { fontFamily: fonts.semibold, fontSize: 17, fontVariant: ['tabular-nums'] },
  meta: { fontFamily: fonts.regular, fontSize: 15 },
});
