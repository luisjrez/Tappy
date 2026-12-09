import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text } from 'react-native';

import { AppButton } from '@/components/app-button';
import { StatusBadge } from '@/components/status-badge';
import { RestoringScreen } from '@/features/session/session-status-screen';
import { useSession } from '@/session/session-context';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { ReviewCard } from './charge-form';
import { useSale } from './queries';

export const ChargeDetailScreen = () => {
  const colors = useColors();
  const router = useRouter();
  const { saleId } = useLocalSearchParams();
  const id = typeof saleId === 'string' ? saleId : '';
  const { state } = useSession();
  const sale = useSale(id);
  const goHome = () => router.replace('/home');
  const retry = () => {
    void sale.refetch();
  };

  if (state.status === 'restoring') {
    return <RestoringScreen />;
  }
  if (state.status !== 'signed_in') {
    return <Redirect href="/" />;
  }
  return (
    <ScrollView
      testID="charge-detail-screen"
      style={{ backgroundColor: colors.canvas }}
      contentContainerStyle={styles.content}
    >
      {sale.isPending ? <ActivityIndicator testID="charge-loading" color={colors.brand} /> : null}
      {sale.isError ? (
        <>
          <Text
            maxFontSizeMultiplier={textScale.body}
            style={[styles.body, { color: colors.textSecondary }]}
          >
            No pudimos cargar el cobro. Revisa tu internet e intenta de nuevo.
          </Text>
          <AppButton testID="charge-detail-retry" label="Reintentar" onPress={retry} />
        </>
      ) : null}
      {sale.data ? (
        <>
          <StatusBadge testID="charge-status" status={sale.data.status} />
          <ReviewCard
            amountCents={sale.data.amountCents}
            concept={sale.data.concept}
            payee={sale.data}
          />
          <Text
            testID="charge-reference"
            accessibilityLabel={`Referencia ${sale.data.reference.split('').join(' ')}`}
            maxFontSizeMultiplier={textScale.body}
            style={[styles.reference, { color: colors.textPrimary }]}
          >
            {sale.data.reference}
          </Text>
        </>
      ) : null}
      <AppButton
        testID="charge-done"
        label="Volver a Inicio"
        variant="secondary"
        onPress={goHome}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: space[24], gap: space[16] },
  body: { fontFamily: fonts.regular, fontSize: 17 },
  reference: { fontFamily: fonts.semibold, fontSize: 20, letterSpacing: 1 },
});
