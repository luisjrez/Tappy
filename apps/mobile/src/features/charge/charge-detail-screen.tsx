import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text } from 'react-native';

import { problemKind } from '@/api/problem';
import type { SaleSummary } from '@/api/sales';
import { chargeStateOf } from '@/charge/charge-state';
import { AppButton } from '@/components/app-button';
import { StatusBadge } from '@/components/status-badge';
import { RestoringScreen } from '@/features/session/session-status-screen';
import { useSession } from '@/session/session-context';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { OutcomeMessage, ReviewCard } from './charge-form';
import {
  NotCurrent,
  Preparing,
  QuotaNotice,
  Received,
  UnderReview,
  Unknown,
  Verifying,
  WaitingPayment,
} from './charge-states';
import { quotaWaitSeconds, useSale } from './queries';
import { useQrAttempt } from './use-qr-attempt';

const updatedFormatter = new Intl.DateTimeFormat('es-MX', {
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
});

const ChargeBody = ({ sale }: { sale: SaleSummary }) => {
  const state = chargeStateOf(sale);
  switch (state) {
    case 'waiting_payment':
      return sale.latestAttempt?.qrPayload ? (
        <WaitingPayment sale={sale} payload={sale.latestAttempt.qrPayload} />
      ) : (
        <Unknown />
      );
    case 'preparing':
    case 'refreshing':
      return <Preparing />;
    case 'verifying':
      return <Verifying expired={sale.latestAttempt?.status === 'expired'} />;
    case 'received':
      return <Received sale={sale} />;
    case 'under_review':
      return <UnderReview sale={sale} />;
    case 'retry_available':
      return <NotCurrent />;
    case 'unknown':
      return <Unknown />;
    case 'no_attempt':
      return <ReviewCard amountCents={sale.amountCents} concept={sale.concept} payee={sale} />;
  }
};

export const ChargeDetailScreen = () => {
  const colors = useColors();
  const router = useRouter();
  const { saleId } = useLocalSearchParams();
  const id = typeof saleId === 'string' ? saleId : '';
  const { state } = useSession();
  const sale = useSale(id);
  const [refreshing, setRefreshing] = useState(false);
  const { request: qrRequest, requestQr: handleRequestQr } = useQrAttempt(id, sale.data);

  if (state.status === 'restoring') {
    return <RestoringScreen />;
  }
  if (state.status !== 'signed_in') {
    return <Redirect href="/" />;
  }

  const reload = async () => {
    setRefreshing(true);
    await sale.refetch();
    setRefreshing(false);
  };
  const handleRefresh = () => {
    void reload();
  };
  const goHome = () => router.replace('/home');
  const retry = () => {
    void sale.refetch();
  };
  const quotaSeconds = quotaWaitSeconds(sale.error);
  const unchecked = sale.data !== undefined && problemKind(sale.error) === 'network';
  const chargeState = sale.data === undefined ? null : chargeStateOf(sale.data);
  const canRequestQr = chargeState === 'no_attempt';
  const canRetry = chargeState === 'retry_available';

  return (
    <ScrollView
      testID="charge-detail-screen"
      style={{ backgroundColor: colors.canvas }}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={colors.brand}
          colors={[colors.brand]}
        />
      }
    >
      {sale.isPending ? <ActivityIndicator testID="charge-loading" color={colors.brand} /> : null}
      {sale.isError && sale.data === undefined ? (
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
      {unchecked ? (
        <OutcomeMessage
          testID="charge-unchecked"
          title="Sin comprobar"
          message={`No hay conexión. Última actualización: ${updatedFormatter.format(new Date(sale.dataUpdatedAt))}. No entregues el pedido hasta ver «Pago recibido».`}
          tone="warning"
        />
      ) : null}
      {quotaSeconds !== null && sale.data !== undefined ? (
        <QuotaNotice seconds={quotaSeconds} />
      ) : null}
      {sale.data ? (
        <>
          <StatusBadge testID="charge-status" status={sale.data.status} />
          <ChargeBody sale={sale.data} />
          {chargeStateOf(sale.data) === 'waiting_payment' ? null : (
            <Text
              testID="charge-reference"
              accessibilityLabel={`Referencia ${sale.data.reference.split('').join(' ')}`}
              maxFontSizeMultiplier={textScale.body}
              style={[styles.reference, { color: colors.textPrimary }]}
            >
              {sale.data.reference}
            </Text>
          )}
        </>
      ) : null}
      {qrRequest.kind === 'uncertain' ? (
        <OutcomeMessage
          testID="charge-qr-uncertain"
          title="No sabemos si se generó el QR"
          message="Reintenta: pediremos el mismo QR y no se duplicará."
          tone="warning"
        />
      ) : null}
      {canRequestQr || qrRequest.kind === 'uncertain' ? (
        <AppButton
          testID="charge-show-qr"
          label={qrRequest.kind === 'requesting' ? 'Generando QR…' : 'Mostrar QR'}
          onPress={handleRequestQr}
          disabled={qrRequest.kind === 'requesting'}
        />
      ) : null}
      {canRetry && qrRequest.kind !== 'uncertain' ? (
        <AppButton
          testID="charge-new-qr"
          label={qrRequest.kind === 'requesting' ? 'Generando QR…' : 'Generar QR nuevo'}
          onPress={handleRequestQr}
          disabled={qrRequest.kind === 'requesting'}
        />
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
