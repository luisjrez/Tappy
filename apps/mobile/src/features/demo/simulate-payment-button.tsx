import { useQueryClient } from '@tanstack/react-query';

import { AppButton } from '@/components/app-button';
import { demoServer } from '@/demo/demo-server';
import { saleKey } from '@/features/charge/queries';

const useSimulatedPayment = (saleId: string) => {
  const queryClient = useQueryClient();
  return () => {
    demoServer.simulatePayment(saleId);
    void queryClient.invalidateQueries({ queryKey: saleKey(saleId) });
  };
};

export const SimulatePaymentButton = ({ saleId }: { saleId: string }) => {
  const simulate = useSimulatedPayment(saleId);
  return (
    <AppButton
      testID="demo-simulate-payment"
      label="Simular pago del cliente"
      variant="secondary"
      onPress={simulate}
    />
  );
};
