import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';

import type { SaleRow } from '@/api/history';
import type { Merchant } from '@/domain/merchant-selection';
import { MerchantGate } from '@/features/merchant/merchant-gate';
import { RestoringScreen } from '@/features/session/session-status-screen';
import type { Remote } from '@/lib/remote';
import { useSession } from '@/session/session-context';

import { type Filter, filters, HistoryList, type MorePages } from './history-list';
import { uniqueRows, useHistory } from './queries';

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

const HistoryContent = ({ merchantId }: { merchantId: string }) => {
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
    <HistoryList
      state={historyState(history, rows)}
      filterKey={filter.key}
      more={morePages(history)}
      onSelectFilter={setFilter}
      onLoadMore={loadMore}
      onRetry={retry}
      onOpen={openSale}
    />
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
