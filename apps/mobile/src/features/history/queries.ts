import { type InfiniteData, useInfiniteQuery } from '@tanstack/react-query';

import { type HistoryPage, listSales, type SaleRow } from '@/api/history';
import { ApiProblem } from '@/api/problem';
import { useSession } from '@/session/session-context';

export const historyKey = (merchantId: string, status: string | null): readonly unknown[] => [
  'history',
  merchantId,
  status,
];

export const uniqueRows = (pages: { items: SaleRow[] }[]): SaleRow[] => {
  const seen = new Set<string>();
  return pages.flatMap((page) =>
    page.items.filter((row) => {
      if (seen.has(row.id)) {
        return false;
      }
      seen.add(row.id);
      return true;
    }),
  );
};

const firstPage: string | null = null;

export const useHistory = (merchantId: string, status: string | null) => {
  const { apiUrl, authorizedCall } = useSession();
  return useInfiniteQuery<
    HistoryPage,
    Error,
    InfiniteData<HistoryPage, string | null>,
    readonly unknown[],
    string | null
  >({
    queryKey: historyKey(merchantId, status),
    enabled: merchantId !== '',
    initialPageParam: firstPage,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    queryFn: async ({ pageParam }) => {
      if (apiUrl === null) {
        throw new ApiProblem({ ok: false, kind: 'session_ended' });
      }
      const result = await authorizedCall((token) =>
        listSales(apiUrl, token, { merchantId, status, cursor: pageParam }),
      );
      if (!result.ok) {
        throw new ApiProblem(result);
      }
      return result.page;
    },
  });
};
