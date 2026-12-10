import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';

import { problemKind } from '@/api/problem';
import type { SaleSummary } from '@/api/sales';
import { chargeStateOf } from '@/charge/charge-state';
import { AppButton } from '@/components/app-button';
import { FormBand } from '@/components/form-band';
import { ScreenScrollView } from '@/components/screen-scroll-view';
import { StatusBadge } from '@/components/status-badge';
import { TextButton } from '@/components/text-button';
import { useDemoMode } from '@/demo/demo-mode';
import type { ChargeFollowState } from '@/domain/follow-up';
import { localDate } from '@/domain/history-days';
import { SimulatePaymentButton } from '@/features/demo/simulate-payment-button';
import { RestoringScreen } from '@/features/session/session-status-screen';
import { useSession } from '@/session/session-context';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { OutcomeMessage, ReviewCard } from './charge-form';
import { ChargeLedger } from './charge-ledger';
import { OutcomeHero } from './charge-outcome';
import {
  HoldOrder,
  NotCurrent,
  OfflineOutcome,
  Preparing,
  QuotaNotice,
  ReceivedDetails,
  ReceivedHero,
  UnderReview,
  Unknown,
  Verifying,
  WaitingHero,
  WaitingPayment,
} from './charge-states';
import { quotaWaitSeconds, useSale } from './queries';
import { ShareReceipt } from './share-receipt';
import { useChargeAnnouncement } from './use-charge-announcement';
import { useQrAttempt } from './use-qr-attempt';

const updatedFormatter = new Intl.DateTimeFormat('es-MX', {
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
});

type Hero = 'waiting' | 'received' | null;

const heroOf = (sale: SaleSummary): Hero => {
  switch (chargeStateOf(sale)) {
    case 'waiting_payment':
      return sale.latestAttempt?.qrPayload ? 'waiting' : null;
    case 'received':
      return 'received';
    default:
      return null;
  }
};

type Layout = 'waiting' | 'received' | 'expired' | 'offline' | 'plain';

const keepsOwnView: ReadonlySet<ChargeFollowState> = new Set([
  'waiting_payment',
  'received',
  'under_review',
]);

const layoutOf = (sale: SaleSummary | undefined, unchecked: boolean): Layout => {
  if (sale === undefined) {
    return 'plain';
  }
  const state = chargeStateOf(sale);
  if (unchecked && !keepsOwnView.has(state)) {
    return 'offline';
  }
  if (state === 'retry_available') {
    return 'expired';
  }
  return heroOf(sale) ?? 'plain';
};

type ChargeHeaderProps = { sale: SaleSummary | undefined; layout: Layout; onBack: () => void };

const ChargeHeader = ({ sale, layout, onBack }: ChargeHeaderProps) => {
  if (sale !== undefined && layout === 'waiting') {
    return <WaitingHero sale={sale} onBack={onBack} />;
  }
  if (sale !== undefined && layout === 'received') {
    return <ReceivedHero sale={sale} onBack={onBack} />;
  }
  if (layout === 'expired' || layout === 'offline') {
    return <OutcomeHero tone={layout} onClose={onBack} />;
  }
  return <FormBand testID="charge-detail" title="Cobro" backLabel="Inicio" onBack={onBack} />;
};

type ChargeBodyProps = { sale: SaleSummary; checkedAt: Date; today: string };

const ChargeBody = ({ sale, checkedAt, today }: ChargeBodyProps) => {
  const state = chargeStateOf(sale);
  switch (state) {
    case 'waiting_payment':
      return sale.latestAttempt?.qrPayload ? (
        <WaitingPayment sale={sale} payload={sale.latestAttempt.qrPayload} now={checkedAt} />
      ) : (
        <Unknown />
      );
    case 'preparing':
    case 'refreshing':
      return <Preparing />;
    case 'verifying':
      return <Verifying expired={sale.latestAttempt?.status === 'expired'} />;
    case 'received':
      return <ReceivedDetails sale={sale} today={today} />;
    case 'under_review':
      return <UnderReview sale={sale} />;
    case 'retry_available':
      return <NotCurrent sale={sale} />;
    case 'unknown':
      return <Unknown />;
    case 'no_attempt':
      return <ReviewCard amountCents={sale.amountCents} concept={sale.concept} payee={sale} />;
  }
};

type ClosingActionProps = { layout: Layout; onHome: () => void; onNewCharge: () => void };

const ClosingAction = ({ layout, onHome, onNewCharge }: ClosingActionProps) => {
  const colors = useColors();
  if (layout === 'received') {
    return (
      <TextButton
        testID="charge-new"
        label="Nuevo cobro"
        color={colors.brand}
        onPress={onNewCharge}
      />
    );
  }
  if (layout === 'expired' || layout === 'offline') {
    return null;
  }
  return (
    <AppButton testID="charge-done" label="Volver a Inicio" variant="secondary" onPress={onHome} />
  );
};

const contentStyleOf = (layout: Layout) => {
  if (layout === 'received') {
    return styles.paidContent;
  }
  if (layout === 'expired' || layout === 'offline') {
    return styles.outcomeContent;
  }
  if (layout === 'waiting') {
    return styles.waitingContent;
  }
  return styles.content;
};

export const ChargeDetailScreen = () => {
  const scheme = useColorScheme();
  const colors = useColors();
  const router = useRouter();
  const { saleId } = useLocalSearchParams();
  const id = typeof saleId === 'string' ? saleId : '';
  const { state } = useSession();
  const demo = useDemoMode();
  const sale = useSale(id);
  const [refreshing, setRefreshing] = useState(false);
  const { request: qrRequest, requestQr: handleRequestQr } = useQrAttempt(id, sale.data);
  useChargeAnnouncement(
    sale.data === undefined ? null : chargeStateOf(sale.data),
    sale.data?.amountCents ?? 0,
  );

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
  const startCharge = () => router.replace('/charge/new');
  const retry = () => {
    void sale.refetch();
  };
  const quotaSeconds = quotaWaitSeconds(sale.error);
  const errorKind = problemKind(sale.error);
  const removed = errorKind === 'not_found' || errorKind === 'forbidden';
  const visible = removed ? undefined : sale.data;
  const unchecked = visible !== undefined && errorKind === 'network';
  const chargeState = visible === undefined ? null : chargeStateOf(visible);
  const layout = layoutOf(visible, unchecked);
  const offline = layout === 'offline';
  const canRequestQr = chargeState === 'no_attempt' && !offline;
  const canRetry = chargeState === 'retry_available' && !offline;
  const lightHero = layout === 'expired' || offline;
  const outcomeLayout = layout === 'received' || lightHero;
  const waiting = chargeState === 'waiting_payment';
  const canShareReceipt = !demo && (chargeState === 'received' || chargeState === 'under_review');

  return (
    <ScreenScrollView
      testID="charge-detail-screen"
      insetBehavior="never"
      contentContainerStyle={styles.fill}
      style={{ backgroundColor: colors.canvas }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={colors.brand}
          colors={[colors.brand]}
        />
      }
    >
      <ChargeHeader sale={visible} layout={layout} onBack={goHome} />
      <Stack.Screen
        options={{ statusBarStyle: lightHero && scheme !== 'dark' ? 'dark' : 'light' }}
      />
      <View style={contentStyleOf(layout)}>
        {sale.isPending ? <ActivityIndicator testID="charge-loading" color={colors.brand} /> : null}
        {removed ? (
          <OutcomeMessage
            testID="charge-not-found"
            title="No encontramos este cobro"
            message="No existe o ya no tienes acceso a él. Revisa el historial de tu comercio."
            tone="error"
          />
        ) : null}
        {sale.isError && visible === undefined && !removed ? (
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
        {unchecked && !offline ? (
          <OutcomeMessage
            testID="charge-unchecked"
            title="Sin comprobar"
            message={`No hay conexión. Última actualización: ${updatedFormatter.format(new Date(sale.dataUpdatedAt))}. No entregues el pedido hasta ver «Pago recibido».`}
            tone="warning"
          />
        ) : null}
        {quotaSeconds !== null && visible !== undefined ? (
          <QuotaNotice seconds={quotaSeconds} />
        ) : null}
        {visible ? (
          <>
            {layout === 'plain' ? (
              <StatusBadge testID="charge-status" status={visible.status} />
            ) : null}
            {offline ? (
              <OfflineOutcome sale={visible} checkedAt={new Date(sale.dataUpdatedAt)} />
            ) : (
              <ChargeBody
                sale={visible}
                checkedAt={new Date(sale.dataUpdatedAt)}
                today={localDate(new Date().toISOString())}
              />
            )}
            {chargeState === 'waiting_payment' || layout !== 'plain' ? null : (
              <Text
                testID="charge-reference"
                accessibilityLabel={`Referencia ${visible.reference.split('').join(' ')}`}
                maxFontSizeMultiplier={textScale.body}
                style={[styles.reference, { color: colors.textPrimary }]}
              >
                {visible.reference}
              </Text>
            )}
            {!offline && (visible.status !== 'open' || visible.transfers.length > 0) ? (
              <ChargeLedger sale={visible} />
            ) : null}
          </>
        ) : null}
        {outcomeLayout || waiting ? (
          <View testID="charge-actions-spacer" style={styles.fill} />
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
        {canShareReceipt ? <ShareReceipt saleId={id} /> : null}
        {demo && chargeState === 'waiting_payment' ? <SimulatePaymentButton saleId={id} /> : null}
        {offline ? (
          <AppButton testID="charge-offline-retry" label="Reintentar ahora" onPress={retry} />
        ) : null}
        {waiting ? (
          <View testID="charge-waiting-footer" style={styles.footer}>
            <HoldOrder />
            <ClosingAction layout={layout} onHome={goHome} onNewCharge={startCharge} />
          </View>
        ) : (
          <ClosingAction layout={layout} onHome={goHome} onNewCharge={startCharge} />
        )}
      </View>
    </ScreenScrollView>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: space[24],
    paddingHorizontal: space[20],
    paddingBottom: 34,
    gap: space[16],
  },
  fill: { flexGrow: 1 },
  footer: { gap: space[16] },
  waitingContent: {
    flexGrow: 1,
    paddingTop: space[24],
    paddingHorizontal: space[20],
    paddingBottom: 34,
    gap: space[16],
  },
  outcomeContent: {
    flexGrow: 1,
    paddingTop: space[24],
    paddingHorizontal: space[24],
    paddingBottom: 34,
    gap: space[16],
  },
  paidContent: {
    flexGrow: 1,
    paddingTop: 28,
    paddingHorizontal: space[24],
    paddingBottom: 34,
    gap: space[16],
  },
  body: { fontFamily: fonts.regular, fontSize: 17 },
  reference: { fontFamily: fonts.semibold, fontSize: 20, letterSpacing: 1 },
});
