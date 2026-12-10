import { useQuery } from '@tanstack/react-query';

import { listSales } from '@/api/history';
import { ApiProblem } from '@/api/problem';
import { useSession } from '@/session/session-context';

export const RECENT_SALES_LIMIT = 5;

export const recentSalesKey: readonly string[] = ['recent-sales'];

export const useRecentSales = (merchantId: string) => {
  const { apiUrl, authorizedCall } = useSession();
  return useQuery({
    queryKey: [...recentSalesKey, merchantId],
    queryFn: async () => {
      if (apiUrl === null) {
        throw new ApiProblem({ ok: false, kind: 'session_ended' });
      }
      const result = await authorizedCall((token) =>
        listSales(apiUrl, token, {
          merchantId,
          status: null,
          cursor: null,
          limit: RECENT_SALES_LIMIT,
        }),
      );
      if (!result.ok) {
        throw new ApiProblem(result);
      }
      return result.page.items;
    },
  });
};

export const PENDING_SALES_LIMIT = 20;

export const pendingSalesKey: readonly string[] = ['pending-sales'];

export type PendingSales = { count: number; more: boolean };

export const usePendingSales = (merchantId: string) => {
  const { apiUrl, authorizedCall } = useSession();
  return useQuery({
    queryKey: [...pendingSalesKey, merchantId],
    queryFn: async (): Promise<PendingSales> => {
      if (apiUrl === null) {
        throw new ApiProblem({ ok: false, kind: 'session_ended' });
      }
      const result = await authorizedCall((token) =>
        listSales(apiUrl, token, {
          merchantId,
          status: 'open',
          cursor: null,
          limit: PENDING_SALES_LIMIT,
        }),
      );
      if (!result.ok) {
        throw new ApiProblem(result);
      }
      return { count: result.page.items.length, more: result.page.nextCursor !== null };
    },
  });
};
