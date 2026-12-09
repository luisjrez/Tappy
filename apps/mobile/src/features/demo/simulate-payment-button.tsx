import { useQueryClient } from '@tanstack/react-query';

import { AppButton } from '@/components/app-button';
import { demoServer } from '@/demo/demo-server';
import { saleKey } from '@/features/charge/queries';

export const SimulatePaymentButton = ({ saleId }: { saleId: string }) => {
  const queryClient = useQueryClient();
  const simulate = () => {
    demoServer.simulatePayment(saleId);
    void queryClient.invalidateQueries({ queryKey: saleKey(saleId) });
  };
  return (
    <AppButton
      testID="demo-simulate-payment"
      label="Simular pago del cliente"
      variant="secondary"
      onPress={simulate}
    />
  );
};
