import { useQuery, useQueryClient } from '@tanstack/react-query';

import { listMerchants, readReceiver } from '@/api/merchants';
import { ApiProblem } from '@/api/problem';
import { useSession } from '@/session/session-context';

export const merchantsKey: readonly string[] = ['merchants'];

export const useMerchants = () => {
  const { apiUrl, authorizedCall } = useSession();
  return useQuery({
    queryKey: merchantsKey,
    queryFn: async () => {
      if (apiUrl === null) {
        throw new ApiProblem({ ok: false, kind: 'session_ended' });
      }
      const result = await authorizedCall((token) => listMerchants(apiUrl, token));
      if (!result.ok) {
        throw new ApiProblem(result);
      }
      return result.merchants;
    },
  });
};

export const useReceiver = (merchantId: string) => {
  const { apiUrl, authorizedCall } = useSession();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ['merchants', merchantId, 'receiver'],
    enabled: merchantId !== '',
    queryFn: async () => {
      if (apiUrl === null) {
        throw new ApiProblem({ ok: false, kind: 'session_ended' });
      }
      const result = await authorizedCall((token) => readReceiver(apiUrl, merchantId, token));
      if (!result.ok) {
        if (result.kind === 'not_found' || result.kind === 'forbidden') {
          await queryClient.invalidateQueries({ queryKey: merchantsKey, exact: true });
        }
        throw new ApiProblem(result);
      }
      return result.lookup;
    },
  });
};
