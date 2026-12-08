import { createContext, type ReactNode, useContext, useMemo, useState } from 'react';

import { selectMerchant } from '@/domain/merchant-selection';
import { useSession } from '@/session/session-context';

import { useMerchants } from './queries';

type Choice = { owner: string; merchantId: string | null; changing: boolean };

type ChosenMerchant = {
  choice: Choice;
  setChoice: (choice: Choice) => void;
};

const ChosenMerchantContext = createContext<ChosenMerchant | null>(null);

const nobody: Choice = { owner: '', merchantId: null, changing: false };

export const SelectedMerchantProvider = ({ children }: { children: ReactNode }) => {
  const [choice, setChoice] = useState<Choice>(nobody);
  const value = useMemo(() => ({ choice, setChoice }), [choice]);
  return <ChosenMerchantContext.Provider value={value}>{children}</ChosenMerchantContext.Provider>;
};

const useChosenMerchant = (): ChosenMerchant => {
  const context = useContext(ChosenMerchantContext);
  if (context === null) {
    throw new Error('useMerchantSelection requires SelectedMerchantProvider');
  }
  return context;
};

export const useMerchantSelection = () => {
  const { state } = useSession();
  const owner = state.status === 'signed_in' ? state.identity.reference : '';
  const { choice, setChoice } = useChosenMerchant();
  const merchants = useMerchants();
  const current = choice.owner === owner ? choice : { ...nobody, owner };
  const selection = merchants.data
    ? selectMerchant(merchants.data, current.merchantId, current.changing)
    : null;
  const choose = (merchantId: string) => setChoice({ owner, merchantId, changing: false });
  const startChanging = () => setChoice({ ...current, changing: true });
  return { merchants, selection, choose, startChanging };
};
