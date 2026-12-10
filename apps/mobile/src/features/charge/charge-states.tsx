import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import type { SaleSummary } from '@/api/sales';
import { AmountText } from '@/components/amount-text';
import { AppSymbol } from '@/components/app-symbol';
import { BrandBand } from '@/components/brand-band';
import { PaymentQr } from '@/components/payment-qr';
import {
  type DetailItem,
  type ExpiryNotice,
  expiryNotice,
  receivedDetails,
} from '@/domain/charge-details';
import { formatMXN, spokenMXN } from '@/domain/money';
import { lastDigits } from '@/domain/receiver-status';
import { brandSurface, fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';
import { useLargeText } from '@/theme/use-large-text';

import { OutcomeMessage } from './charge-form';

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

const heroLine = (concept: string | null): string =>
  concept === null ? 'Cobro con QR CoDi' : concept;

export const WaitingHero = ({ sale }: { sale: SaleSummary }) => (
  <BrandBand testID="charge-waiting-hero">
    <View style={styles.heroTitleRow}>
      <AppSymbol
        name={{ ios: 'hourglass', android: 'hourglass_empty' }}
        size={22}
        tintColor={brandSurface.accent}
      />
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
    <Text maxFontSizeMultiplier={textScale.body} style={styles.heroNote}>
      {heroLine(sale.concept)}
    </Text>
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
        { backgroundColor: colors.warningSurface, borderColor: colors.warning },
      ]}
    >
      <AppSymbol name={{ ios: 'timer', android: 'timer' }} size={28} tintColor={colors.warning} />
      <View style={styles.expiryText}>
        <Text
          maxFontSizeMultiplier={textScale.body}
          style={[styles.expiryTitle, { color: colors.warning }]}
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

type WaitingPaymentProps = { sale: SaleSummary; payload: string; now: Date };

export const WaitingPayment = ({ sale, payload, now }: WaitingPaymentProps) => {
  const attempt = sale.latestAttempt;
  const notice = expiryNotice(attempt?.expiresAt ?? null, now);
  return (
    <View style={styles.section}>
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
      <Line>Tu cliente lo escanea desde la app de su banco.</Line>
      {notice === null ? null : <ExpiryCard notice={notice} />}
      <Line testID="charge-qr-beneficiary">{sale.beneficiaryName}</Line>
      <Line>{`Cuenta ···· ${lastDigits(sale.maskedAccount)}`}</Line>
      <Line testID="charge-qr-reference">{sale.reference}</Line>
      <Line>Entrega el pedido solo cuando veas «Pago recibido».</Line>
      {attempt?.latePaymentPossible ? (
        <Line testID="charge-late-payment">
          El QR anterior todavía podría recibir un pago tardío. Si llega, lo verás en revisión y no
          se perderá.
        </Line>
      ) : null}
      <Line testID="charge-leave-note">
        {notice === null
          ? 'Salir de esta pantalla no cancela el cobro.'
          : `Salir de esta pantalla no cancela el cobro: el QR sigue vigente hasta las ${notice.time}`}
      </Line>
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

export const ReceivedHero = ({ sale }: { sale: SaleSummary }) => (
  <BrandBand testID="charge-received">
    <View accessible style={styles.heroBlock}>
      <View style={styles.heroTitleRow}>
        <AppSymbol
          name={{ ios: 'checkmark.circle', android: 'check_circle' }}
          size={22}
          tintColor={brandSurface.accent}
        />
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={textScale.body}
          style={styles.heroTitle}
        >
          Pago recibido
        </Text>
      </View>
      <AmountText
        testID="charge-received-amount"
        cents={sale.amountCents}
        size="large"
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
          Confirmado por el banco vía CoDi. Ya puedes entregar el pedido.
        </Text>
      )}
    </View>
  </BrandBand>
);

const DetailCell = ({ item }: { item: DetailItem }) => {
  const colors = useColors();
  return (
    <View testID={`charge-detail-${item.key}`} accessible style={styles.cell}>
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.cellLabel, { color: colors.textSecondary }]}
      >
        {item.label}
      </Text>
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.cellValue, { color: colors.textPrimary }]}
      >
        {item.value}
      </Text>
    </View>
  );
};

export const ReceivedDetails = ({ sale }: { sale: SaleSummary }) => {
  const largeText = useLargeText();
  return (
    <View testID="charge-received-details" style={styles.grid}>
      {receivedDetails(sale).map((item) => (
        <View
          key={item.key}
          style={largeText || item.key === 'tracking' ? styles.fullCell : styles.halfCell}
        >
          <DetailCell item={item} />
        </View>
      ))}
    </View>
  );
};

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

export const NotCurrent = () => (
  <OutcomeMessage
    testID="charge-not-current"
    title="Este QR ya no está vigente"
    message="Nadie lo pagó. Puedes generar un QR nuevo para el mismo cobro: el monto y la referencia no cambian."
    tone="warning"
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
  heroBlock: { gap: space[8] },
  heroTitleRow: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  heroTitle: { fontFamily: fonts.bold, fontSize: 20, color: brandSurface.text, flexShrink: 1 },
  heroNote: { fontFamily: fonts.regular, fontSize: 15, color: brandSurface.text },
  expiry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    padding: space[16],
    borderWidth: 1,
    borderRadius: radius.md,
  },
  expiryText: { flexShrink: 1, gap: space[4] },
  expiryTitle: { fontFamily: fonts.bold, fontSize: 20 },
  expiryNote: { fontFamily: fonts.medium, fontSize: 15 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space[20] },
  halfCell: { width: '50%', paddingRight: space[12] },
  fullCell: { width: '100%' },
  cell: { gap: space[4] },
  cellLabel: { fontFamily: fonts.regular, fontSize: 15 },
  cellValue: { fontFamily: fonts.semibold, fontSize: 17 },
});
