import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import type { SaleRow } from '@/api/history';
import { groupByDay, localDate, monthsOf } from '@/domain/history-days';
import type { Merchant } from '@/domain/merchant-selection';
import { MerchantGate } from '@/features/merchant/merchant-gate';
import { RestoringScreen } from '@/features/session/session-status-screen';
import type { Remote } from '@/lib/remote';
import { useSession } from '@/session/session-context';

import { type Filter, filters } from './filters';
import { HistoryList, type MorePages } from './history-list';
import { uniqueRows, useHistory, useReceivedByDay } from './queries';

type HistoryQuery = ReturnType<typeof useHistory>;

const historyState = (history: HistoryQuery, rows: SaleRow[]): Remote<SaleRow[]> => {
  if (rows.length > 0 || history.isSuccess) {
    return { kind: 'ready', data: rows, refreshFailed: false };
  }
  return history.isError ? { kind: 'error' } : { kind: 'loading' };
};

const morePages = (history: HistoryQuery): MorePages => {
  if (!history.hasNextPage) {
    return 'none';
  }
  return history.isFetchingNextPage ? 'loading' : 'available';
};

const initialFilter = (status: unknown): Filter =>
  filters.find((option) => option.status !== null && option.status === status) ?? filters[0];

const filterByKey = (key: string): Filter =>
  filters.find((option) => option.key === key) ?? filters[0];

const HistoryContent = ({ merchantId, status }: { merchantId: string; status: unknown }) => {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>(() => initialFilter(status));
  const history = useHistory(merchantId, filter.status);
  const rows = history.data ? uniqueRows(history.data.pages) : [];
  const receivedByDay = useReceivedByDay(
    merchantId,
    monthsOf(groupByDay(rows).map((group) => group.date)),
  );
  const selectFilter = (key: string) => setFilter(filterByKey(key));
  const openSale = (saleId: string) =>
    router.push({ pathname: '/charge/[saleId]', params: { saleId } });
  const loadMore = () => {
    void history.fetchNextPage();
  };
  const retry = () => {
    void history.refetch();
  };

  return (
    <HistoryList
      state={historyState(history, rows)}
      filterKey={filter.key}
      more={morePages(history)}
      today={localDate(new Date().toISOString())}
      receivedByDay={receivedByDay}
      onSelectFilter={selectFilter}
      onLoadMore={loadMore}
      onRetry={retry}
      onOpen={openSale}
    />
  );
};

export const HistoryScreen = () => {
  const { status } = useLocalSearchParams();
  const { state } = useSession();
  const renderHistory = (merchant: Merchant) => (
    <HistoryContent
      key={`${merchant.id}-${String(status)}`}
      merchantId={merchant.id}
      status={status}
    />
  );
  if (state.status === 'restoring') {
    return <RestoringScreen />;
  }
  if (state.status !== 'signed_in') {
    return <Redirect href="/" />;
  }
  return <MerchantGate>{renderHistory}</MerchantGate>;
};
