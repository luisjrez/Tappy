import { useQuery } from '@tanstack/react-query';

import { ApiProblem } from '@/api/problem';
import { readPeriodSummary, type SummaryQuery } from '@/api/summary';
import { useSession } from '@/session/session-context';

export const summaryKey: readonly string[] = ['summary'];

export const usePeriodSummary = (query: SummaryQuery) => {
  const { apiUrl, authorizedCall } = useSession();
  return useQuery({
    queryKey: [...summaryKey, query.merchantId, query.period, query.date],
    enabled: query.merchantId !== '',
    queryFn: async () => {
      if (apiUrl === null) {
        throw new ApiProblem({ ok: false, kind: 'session_ended' });
      }
      const result = await authorizedCall((token) => readPeriodSummary(apiUrl, token, query));
      if (!result.ok) {
        throw new ApiProblem(result);
      }
      return result.summary;
    },
  });
};
