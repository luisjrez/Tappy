import { useQueryClient } from '@tanstack/react-query';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text } from 'react-native';

import { requestQrAttempt } from '@/api/attempts';
import type { SaleSummary } from '@/api/sales';
import { chargeStateOf } from '@/charge/charge-state';
import { AppButton } from '@/components/app-button';
import { StatusBadge } from '@/components/status-badge';
import { createIdempotencyKey } from '@/domain/idempotency';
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
import { quotaWaitSeconds, saleKey, useSale } from './queries';

type QrRequest = { kind: 'idle' } | { kind: 'requesting' } | { kind: 'uncertain' };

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
      return <Verifying />;
    case 'received':
      return <Received sale={sale} />;
    case 'under_review':
      return <UnderReview />;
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
  const queryClient = useQueryClient();
  const { saleId } = useLocalSearchParams();
  const id = typeof saleId === 'string' ? saleId : '';
  const { state, apiUrl, authorizedCall } = useSession();
  const sale = useSale(id);
  const [qrRequest, setQrRequest] = useState<QrRequest>({ kind: 'idle' });
  const qrKey = useRef<string | null>(null);

  if (state.status === 'restoring') {
    return <RestoringScreen />;
  }
  if (state.status !== 'signed_in') {
    return <Redirect href="/" />;
  }

  const requestQr = async () => {
    if (apiUrl === null || qrRequest.kind === 'requesting') {
      return;
    }
    qrKey.current ??= createIdempotencyKey();
    const key = qrKey.current;
    setQrRequest({ kind: 'requesting' });
    try {
      const result = await authorizedCall((token) => requestQrAttempt(apiUrl, token, id, key));
      const settled = result.ok || result.kind === 'conflict' || result.kind === 'provider';
      if (settled) {
        qrKey.current = null;
      }
      setQrRequest(settled ? { kind: 'idle' } : { kind: 'uncertain' });
    } catch {
      setQrRequest({ kind: 'uncertain' });
    }
    await queryClient.invalidateQueries({ queryKey: saleKey(id) });
  };
  const handleRequestQr = () => {
    void requestQr();
  };
  const goHome = () => router.replace('/home');
  const retry = () => {
    void sale.refetch();
  };
  const quotaSeconds = quotaWaitSeconds(sale.error);
  const canRequestQr = sale.data !== undefined && chargeStateOf(sale.data) === 'no_attempt';

  return (
    <ScrollView
      testID="charge-detail-screen"
      style={{ backgroundColor: colors.canvas }}
      contentContainerStyle={styles.content}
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
