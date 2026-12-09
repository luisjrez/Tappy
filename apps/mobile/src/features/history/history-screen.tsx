import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { SaleRowItem } from '@/components/sale-row';
import type { Merchant } from '@/domain/merchant-selection';
import { MerchantGate } from '@/features/merchant/merchant-gate';
import { RestoringScreen } from '@/features/session/session-status-screen';
import { useSession } from '@/session/session-context';
import { fonts, radius, space, textScale, touchTarget } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { uniqueRows, useHistory } from './queries';

type Filter = { key: string; label: string; status: string | null };

const filters: Filter[] = [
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

const HistoryContent = ({ merchantId }: { merchantId: string }) => {
  const colors = useColors();
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>(filters[0]);
  const history = useHistory(merchantId, filter.status);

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
        <SaleRowItem
          key={row.id}
          testID={`history-row-${row.id}`}
          statusTestID={`history-status-${row.id}`}
          amountTestID={`history-amount-${row.id}`}
          row={row}
          onOpen={openSale}
        />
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

const renderHistory = (merchant: Merchant) => (
  <HistoryContent key={merchant.id} merchantId={merchant.id} />
);

export const HistoryScreen = () => {
  const { state } = useSession();
  if (state.status === 'restoring') {
    return <RestoringScreen />;
  }
  if (state.status !== 'signed_in') {
    return <Redirect href="/" />;
  }
  return <MerchantGate>{renderHistory}</MerchantGate>;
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
