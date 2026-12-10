import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useMerchantSelection } from '@/features/merchant/selected-merchant';
import { usePeriodSummary } from '@/features/summary/queries';
import { remoteOf } from '@/lib/remote';
import { space } from '@/theme/tokens';

import { RecentSalesCard, TodayReceivedCard } from './home-cards';
import { useRecentSales } from './queries';

const TodayReceivedSection = ({ merchantId }: { merchantId: string }) => {
  const today = usePeriodSummary({ merchantId, period: 'day', date: null });
  const retry = () => {
    void today.refetch();
  };
  const received = remoteOf({
    data: today.data
      ? { receivedCents: today.data.counts.received_amount_cents, updatedAt: today.dataUpdatedAt }
      : undefined,
    isError: today.isError,
  });
  return <TodayReceivedCard state={received} onRetry={retry} />;
};

const RecentSalesSection = ({ merchantId }: { merchantId: string }) => {
  const router = useRouter();
  const recent = useRecentSales(merchantId);
  const retry = () => {
    void recent.refetch();
  };
  const openSale = (saleId: string) =>
    router.push({ pathname: '/charge/[saleId]', params: { saleId } });
  return <RecentSalesCard state={remoteOf(recent)} onRetry={retry} onOpen={openSale} />;
};

export const HomeSections = () => {
  const { selection } = useMerchantSelection();
  if (selection?.kind !== 'selected') {
    return null;
  }
  return (
    <View key={selection.merchant.id} style={styles.sections}>
      <TodayReceivedSection merchantId={selection.merchant.id} />
      <RecentSalesSection merchantId={selection.merchant.id} />
    </View>
  );
};

const styles = StyleSheet.create({
  sections: { gap: space[16] },
});
