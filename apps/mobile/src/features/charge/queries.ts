import { useQuery } from '@tanstack/react-query';

import { ApiProblem } from '@/api/problem';
import { readSale } from '@/api/sales';
import { useSession } from '@/session/session-context';

export const saleKey = (saleId: string): readonly string[] => ['sales', saleId];

export const useSale = (saleId: string) => {
  const { apiUrl, authorizedCall } = useSession();
  return useQuery({
    queryKey: saleKey(saleId),
    enabled: saleId !== '',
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
