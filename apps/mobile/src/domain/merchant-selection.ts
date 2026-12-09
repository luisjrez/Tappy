export type Merchant = {
  id: string;
  name: string;
};

export type MerchantSelection =
  | { kind: 'none' }
  | { kind: 'selected'; merchant: Merchant }
  | { kind: 'choose'; merchants: Merchant[] };

export const selectMerchant = (
  merchants: Merchant[],
  chosenId: string | null,
  changing = false,
): MerchantSelection => {
  if (changing && merchants.length > 1) {
    return { kind: 'choose', merchants };
  }
  const chosen = merchants.find((merchant) => merchant.id === chosenId);
  if (chosen) {
    return { kind: 'selected', merchant: chosen };
  }
  const [only, ...others] = merchants;
  if (only === undefined) {
    return { kind: 'none' };
  }
  return others.length === 0 ? { kind: 'selected', merchant: only } : { kind: 'choose', merchants };
};
