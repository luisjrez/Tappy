import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { SaleSummary } from '@/api/sales';
import { AmountText } from '@/components/amount-text';
import { AppIcon } from '@/components/app-icon';
import { BrandBand } from '@/components/brand-band';
import { BandBack } from '@/components/form-band';
import { PaymentQr } from '@/components/payment-qr';
import {
  type ExpiryNotice,
  expiryNotice,
  expiryTime,
  receivedDetails,
} from '@/domain/charge-details';
import { formatMXN, spokenMXN } from '@/domain/money';
import { lastDigits } from '@/domain/receiver-status';
import { brandSurface, fonts, pendingBadge, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { OutcomeMessage } from './charge-form';
import { type Fact, FactGrid, OutcomeBody } from './charge-outcome';

const Line = ({ testID, children }: { testID?: string; children: string }) => {
  const colors = useColors();
  return (
    <Text
      testID={testID}
      maxFontSizeMultiplier={textScale.body}
      style={[styles.body, { color: colors.textSecondary }]}
    >
      {children}
    </Text>
  );
};

const Note = ({ testID, children }: { testID?: string; children: string }) => {
  const colors = useColors();
  return (
    <Text
      testID={testID}
      maxFontSizeMultiplier={textScale.body}
      style={[styles.note, { color: colors.textSecondary }]}
    >
      {children}
    </Text>
  );
};

const heroLine = (concept: string | null): string =>
  concept === null ? 'Cobro con QR CoDi' : concept;

type HeroProps = { sale: SaleSummary; onBack: () => void };

export const WaitingHero = ({ sale, onBack }: HeroProps) => (
  <BrandBand testID="charge-waiting-hero" underStatusBar statusGap={0} gap={0} deco={null}>
    <View testID="charge-waiting-nav" style={styles.heroNav}>
      <BandBack testID="charge-detail-back" target="Inicio" onPress={onBack} />
    </View>
    <View style={styles.heroContent}>
      <View testID="charge-waiting-status" style={[styles.heroTitleRow, styles.heroStatus]}>
        <View style={styles.pendingBadge}>
          <AppIcon name={'hourglass'} size={18} color={pendingBadge.icon} />
        </View>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={textScale.body}
          style={styles.heroTitle}
        >
          Esperando a tu cliente
        </Text>
      </View>
      <AmountText
        testID="charge-qr-amount"
        cents={sale.amountCents}
        size="large"
        color={brandSurface.text}
      />
      <View testID="charge-qr-concept" style={styles.conceptRow}>
        <Text maxFontSizeMultiplier={textScale.body} style={styles.heroNote}>
          {`${heroLine(sale.concept)} · Ref. `}
        </Text>
        <Text
          testID="charge-qr-reference"
          maxFontSizeMultiplier={textScale.body}
          style={styles.heroNote}
        >
          {sale.reference}
        </Text>
      </View>
    </View>
  </BrandBand>
);

const ExpiryCard = ({ notice }: { notice: ExpiryNotice }) => {
  const colors = useColors();
  return (
    <View
      testID="charge-qr-expiry"
      accessible
      accessibilityLabel={`${notice.remaining}, a las ${notice.time}`}
      style={[
        styles.expiry,
        { backgroundColor: colors.warningSurface, borderColor: colors.warningBorder },
      ]}
    >
      <View style={[styles.expiryBadge, { backgroundColor: pendingBadge.background }]}>
        <AppIcon name={'timer'} size={24} color={pendingBadge.icon} />
      </View>
      <View style={styles.expiryText}>
        <Text
          maxFontSizeMultiplier={textScale.body}
          style={[styles.expiryTitle, { color: colors.warningStrong }]}
        >
          {notice.remaining}
        </Text>
        <Text
          maxFontSizeMultiplier={textScale.body}
          style={[styles.expiryNote, { color: colors.warning }]}
        >
          {`a las ${notice.time}`}
        </Text>
      </View>
    </View>
  );
};

export const HoldOrder = () => {
  const colors = useColors();
  return (
    <View testID="charge-hold-order" accessible style={styles.holdOrder}>
      <AppIcon name={'hand'} size={18} color={colors.warning} />
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.holdText, { color: colors.warning }]}
      >
        Entrega el pedido al ver «Pago recibido»
      </Text>
    </View>
  );
};

const Hint = () => {
  const colors = useColors();
  return (
    <Text
      testID="charge-qr-hint"
      maxFontSizeMultiplier={textScale.body}
      style={[styles.hint, { color: colors.textPrimary }]}
    >
      Escanea desde la app de tu banco
    </Text>
  );
};

type WaitingPaymentProps = { sale: SaleSummary; payload: string; now: Date };

export const WaitingPayment = ({ sale, payload, now }: WaitingPaymentProps) => {
  const attempt = sale.latestAttempt;
  const notice = expiryNotice(attempt?.expiresAt ?? null, now);
  return (
    <View style={styles.waiting}>
      {attempt?.simulated ? (
        <OutcomeMessage
          testID="charge-simulated"
          title="QR de prueba"
          message="Este QR es simulado y no se puede pagar con un banco."
          tone="warning"
        />
      ) : null}
      <PaymentQr
        testID="charge-qr"
        payload={payload}
        accessibilityLabel={`Código QR para pagar ${spokenMXN(sale.amountCents)}`}
      />
      <Hint />
      {notice === null ? null : <ExpiryCard notice={notice} />}
      <View style={styles.payee}>
        <Note testID="charge-qr-beneficiary">{sale.beneficiaryName}</Note>
        <Note>{`Cuenta ···· ${lastDigits(sale.maskedAccount)}`}</Note>
      </View>
      {attempt?.latePaymentPossible ? (
        <Note testID="charge-late-payment">
          El QR anterior todavía podría recibir un pago tardío. Si llega, lo verás en revisión y no
          se perderá.
        </Note>
      ) : null}
      <Note testID="charge-leave-note">
        {notice === null
          ? 'Salir de esta pantalla no cancela el cobro.'
          : `Salir de esta pantalla no cancela el cobro: el QR sigue vigente hasta las ${notice.time}`}
      </Note>
    </View>
  );
};

export const Preparing = () => {
  const colors = useColors();
  return (
    <View testID="charge-preparing" style={styles.section}>
      <ActivityIndicator color={colors.brand} />
      <Line>Preparando el QR…</Line>
    </View>
  );
};

export const Verifying = ({ expired }: { expired: boolean }) => (
  <OutcomeMessage
    testID="charge-verifying"
    title="Comprobando con el banco"
    message={
      expired
        ? 'El QR venció. Estamos comprobando si alguien alcanzó a pagarlo antes de permitir otro. No cobres por otro medio todavía.'
        : 'Todavía no hay confirmación. No cobres de nuevo ni entregues el pedido hasta ver «Pago recibido».'
    }
    tone="warning"
  />
);

const paidArt = {
  source: require('../../../assets/illustrations/paid-coins.png'),
  top: 56,
  left: 176,
  width: 240,
  height: 190,
};

const CloseNav = ({ onClose }: { onClose: () => void }) => (
  <View style={styles.closeNav}>
    <Pressable
      testID="charge-detail-close"
      accessibilityRole="button"
      accessibilityLabel="Cerrar"
      hitSlop={space[8]}
      onPress={onClose}
      style={styles.closeButton}
    >
      <AppIcon name={'x'} size={26} color={brandSurface.text} />
    </Pressable>
  </View>
);

export const ReceivedHero = ({ sale, onBack }: HeroProps) => (
  <BrandBand
    testID="charge-received"
    underStatusBar
    statusGap={0}
    gap={0}
    bottom={28}
    deco={null}
    art={paidArt}
  >
    <CloseNav onClose={onBack} />
    <View accessible style={styles.paidBlock}>
      <View style={styles.heroTitleRow}>
        <AppIcon name={'circle-check'} size={24} color={brandSurface.accent} />
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={textScale.body}
          style={styles.paidTitle}
        >
          Pago recibido
        </Text>
      </View>
      <AmountText
        testID="charge-received-amount"
        cents={sale.amountCents}
        size="display"
        color={brandSurface.text}
      />
      {sale.latestAttempt?.simulated ? (
        <Text
          testID="charge-received-simulated"
          maxFontSizeMultiplier={textScale.body}
          style={styles.heroNote}
        >
          Pago simulado: no es dinero real.
        </Text>
      ) : (
        <Text maxFontSizeMultiplier={textScale.body} style={styles.heroNote}>
          Confirmado por el banco vía CoDi
        </Text>
      )}
    </View>
  </BrandBand>
);

const receivedFacts = (sale: SaleSummary, today: string): Fact[] =>
  receivedDetails(sale, today).map((item) => ({
    testID: `charge-detail-${item.key}`,
    label: item.label,
    value: item.value,
    wide: item.wide,
  }));

type ReceivedDetailsProps = { sale: SaleSummary; today: string };

export const ReceivedDetails = ({ sale, today }: ReceivedDetailsProps) => (
  <View testID="charge-received-details">
    <FactGrid facts={receivedFacts(sale, today)} labelSize={14} rowGap={22} />
  </View>
);

export const UnderReview = ({ sale }: { sale: SaleSummary }) => (
  <View style={styles.section}>
    <OutcomeMessage
      testID="charge-review"
      title="En revisión"
      message="Llegó un pago que necesita revisión. No lo trates como recibido hasta que el equipo lo confirme."
      tone="warning"
    />
    {sale.confirmedAmountCents > 0 ? (
      <Line testID="charge-review-received">
        {`Recibido en la cuenta hasta ahora: ${formatMXN(sale.confirmedAmountCents)}`}
      </Line>
    ) : null}
  </View>
);

const expiredStatus = (expiresAt: string | null): string =>
  expiresAt === null ? 'Venció' : `Venció a las ${expiryTime(expiresAt)}`;

export const chargeFacts = (sale: SaleSummary): Fact[] => [
  { testID: 'charge-fact-amount', label: 'Monto', value: formatMXN(sale.amountCents) },
  ...(sale.concept === null
    ? []
    : [{ testID: 'charge-fact-concept', label: 'Concepto', value: sale.concept }]),
  { testID: 'charge-fact-method', label: 'Método', value: 'QR CoDi' },
  { testID: 'charge-reference', label: 'Referencia', value: sale.reference },
];

export const NotCurrent = ({ sale }: { sale: SaleSummary }) => (
  <OutcomeBody
    testID="charge-not-current"
    tone="expired"
    status={{ icon: 'timer-off', text: expiredStatus(sale.latestAttempt?.expiresAt ?? null) }}
    title="Este QR ya no se puede pagar"
    message="Nadie lo pagó. Genera uno nuevo por el mismo monto y con la misma referencia."
    facts={chargeFacts(sale)}
  />
);

const offlineFacts = (sale: SaleSummary): Fact[] => [
  { testID: 'charge-fact-amount', label: 'Monto', value: formatMXN(sale.amountCents) },
  { testID: 'charge-fact-method', label: 'Método', value: 'QR CoDi' },
  { testID: 'charge-fact-state', label: 'Estado', value: 'Sin comprobar' },
  { testID: 'charge-reference', label: 'Referencia', value: sale.reference },
];

type OfflineOutcomeProps = { sale: SaleSummary; checkedAt: Date };

export const OfflineOutcome = ({ sale, checkedAt }: OfflineOutcomeProps) => (
  <OutcomeBody
    testID="charge-offline"
    tone="offline"
    status={{ icon: 'wifi-off', text: `Sin conexión · ${expiryTime(checkedAt.toISOString())}` }}
    title="Aún no podemos comprobar este pago"
    message="Cuando vuelva el internet revisaremos con el banco si ya llegó. Por ahora no está confirmado."
    facts={offlineFacts(sale)}
    tip={{ icon: 'hand', text: 'Entrega el pedido solo cuando veas «Pago recibido».' }}
  />
);

export const Unknown = () => (
  <OutcomeMessage
    testID="charge-unknown"
    title="Estado desconocido"
    message="No pudimos interpretar el estado del cobro. No repitas el cobro; vuelve a consultarlo en unos momentos."
    tone="error"
  />
);

export const QuotaNotice = ({ seconds }: { seconds: number }) => (
  <OutcomeMessage
    testID="charge-quota"
    title="Muchas consultas seguidas"
    message={`Volveremos a consultar en ${seconds} segundos.`}
    tone="warning"
  />
);

const styles = StyleSheet.create({
  section: { gap: space[12] },
  body: { fontFamily: fonts.regular, fontSize: 17 },
  note: { fontFamily: fonts.regular, fontSize: 15, textAlign: 'center' },
  waiting: { gap: space[16], alignItems: 'center' },
  heroTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroNav: { height: 52, justifyContent: 'center', marginHorizontal: -space[8] },
  heroContent: { gap: 10 },
  heroStatus: { paddingBottom: space[4] },
  pendingBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: pendingBadge.background,
  },
  heroTitle: { fontFamily: fonts.bold, fontSize: 18, color: brandSurface.text, flexShrink: 1 },
  heroNote: { fontFamily: fonts.regular, fontSize: 15, color: brandSurface.muted },
  conceptRow: { flexDirection: 'row', flexWrap: 'wrap' },
  hint: { fontFamily: fonts.semibold, fontSize: 16, textAlign: 'center' },
  payee: { alignItems: 'center', gap: space[4] },
  holdOrder: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: space[8] },
  holdText: { fontFamily: fonts.semibold, fontSize: 15, flexShrink: 1 },
  expiry: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    paddingVertical: 13,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderRadius: radius.lg,
  },
  expiryBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expiryText: { flexShrink: 1, gap: 2 },
  expiryTitle: { fontFamily: fonts.bold, fontSize: 20 },
  expiryNote: { fontFamily: fonts.medium, fontSize: 15 },
  closeNav: { height: 52, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
  closeButton: {
    width: 48,
    height: 48,
    marginRight: -space[8],
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  paidBlock: { gap: space[8] },
  paidTitle: { fontFamily: fonts.bold, fontSize: 22, color: brandSurface.text, flexShrink: 1 },
});
