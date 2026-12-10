import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { localDate } from '@/domain/history-days';
import type { Merchant } from '@/domain/merchant-selection';
import { useMerchantSelection } from '@/features/merchant/selected-merchant';
import { usePeriodSummary } from '@/features/summary/queries';
import { remoteOf } from '@/lib/remote';
import { brandSurface, fonts, space, textScale } from '@/theme/tokens';

import { PendingSalesRow, RecentSalesCard, TodayReceivedHero } from './home-cards';
import { usePendingSales, useRecentSales } from './queries';

const TodayReceivedSection = ({ merchantId }: { merchantId: string }) => {
  const today = usePeriodSummary({ merchantId, period: 'day', date: null });
  const retry = () => {
    void today.refetch();
  };
  const received = remoteOf({
    data: today.data
      ? {
          receivedCents: today.data.counts.received_amount_cents,
          transfers: today.data.counts.transfer_count,
          updatedAt: today.dataUpdatedAt,
        }
      : undefined,
    isError: today.isError,
  });
  return <TodayReceivedHero state={received} onRetry={retry} />;
};

const PendingSalesSection = ({ merchantId }: { merchantId: string }) => {
  const router = useRouter();
  const pending = usePendingSales(merchantId);
  const openPending = () => router.navigate({ pathname: '/history', params: { status: 'open' } });
  return <PendingSalesRow state={remoteOf(pending)} onOpen={openPending} />;
};

const RecentSalesSection = ({ merchantId }: { merchantId: string }) => {
  const router = useRouter();
  const recent = useRecentSales(merchantId);
  const retry = () => {
    void recent.refetch();
  };
  const openSale = (saleId: string) =>
    router.push({ pathname: '/charge/[saleId]', params: { saleId } });
  const openAll = () => router.navigate({ pathname: '/history', params: { status: 'all' } });
  return (
    <RecentSalesCard
      state={remoteOf(recent)}
      today={localDate(new Date().toISOString())}
      onRetry={retry}
      onOpen={openSale}
      onOpenAll={openAll}
    />
  );
};

const selectedMerchant = (
  selection: ReturnType<typeof useMerchantSelection>['selection'],
): Merchant | null => (selection?.kind === 'selected' ? selection.merchant : null);

export const HomeHero = () => {
  const merchant = selectedMerchant(useMerchantSelection().selection);
  if (merchant === null) {
    return null;
  }
  return (
    <View key={merchant.id} style={styles.hero}>
      <Text
        testID="merchant-name"
        accessibilityRole="header"
        maxFontSizeMultiplier={textScale.display}
        style={styles.merchant}
      >
        {merchant.name}
      </Text>
      <TodayReceivedSection merchantId={merchant.id} />
    </View>
  );
};

export const HomePending = () => {
  const merchant = selectedMerchant(useMerchantSelection().selection);
  return merchant === null ? null : (
    <PendingSalesSection key={merchant.id} merchantId={merchant.id} />
  );
};

export const HomeRecent = () => {
  const merchant = selectedMerchant(useMerchantSelection().selection);
  return merchant === null ? null : (
    <RecentSalesSection key={merchant.id} merchantId={merchant.id} />
  );
};

const styles = StyleSheet.create({
  hero: { gap: space[20] },
  merchant: { fontFamily: fonts.bold, fontSize: 24, letterSpacing: -0.4, color: brandSurface.text },
});
