import { useQuery } from '@tanstack/react-query';

import { ApiProblem } from '@/api/problem';
import { readSale } from '@/api/sales';
import { chargeStateOf } from '@/charge/charge-state';
import { followUpInterval } from '@/domain/follow-up';
import { useSession } from '@/session/session-context';

export const saleKey = (saleId: string): readonly string[] => ['sales', saleId];

export const quotaWaitSeconds = (error: unknown): number | null =>
  error instanceof ApiProblem && error.problem.kind === 'quota'
    ? (error.problem.retryAfterSeconds ?? 30)
    : null;

export const useSale = (saleId: string) => {
  const { apiUrl, authorizedCall } = useSession();
  return useQuery({
    queryKey: saleKey(saleId),
    enabled: saleId !== '',
    retry: false,
    refetchOnWindowFocus: 'always',
    refetchInterval: (query) => {
      const sale = query.state.data;
      return sale === undefined
        ? false
        : followUpInterval(chargeStateOf(sale), quotaWaitSeconds(query.state.error));
    },
    queryFn: async () => {
      if (apiUrl === null) {
        throw new ApiProblem({ ok: false, kind: 'session_ended' });
      }
      const result = await authorizedCall((token) => readSale(apiUrl, token, saleId));
      if (!result.ok) {
        throw new ApiProblem(result);
      }
      return result.sale;
    },
  });
};
