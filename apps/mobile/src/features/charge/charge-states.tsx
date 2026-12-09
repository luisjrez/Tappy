import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import type { SaleSummary } from '@/api/sales';
import { AmountText } from '@/components/amount-text';
import { PaymentQr } from '@/components/payment-qr';
import { spokenMXN } from '@/domain/money';
import { lastDigits } from '@/domain/receiver-status';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { OutcomeMessage } from './charge-form';

const timeFormatter = new Intl.DateTimeFormat('es-MX', { hour: 'numeric', minute: '2-digit' });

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

export const WaitingPayment = ({ sale, payload }: { sale: SaleSummary; payload: string }) => {
  const colors = useColors();
  const attempt = sale.latestAttempt;
  const expiresAt = attempt?.expiresAt ? new Date(attempt.expiresAt) : null;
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
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={textScale.display}
        style={[styles.title, { color: colors.textPrimary }]}
      >
        Esperando a tu cliente
      </Text>
      <AmountText testID="charge-qr-amount" cents={sale.amountCents} size="large" />
      <PaymentQr
        testID="charge-qr"
        payload={payload}
        accessibilityLabel={`Código QR para pagar ${spokenMXN(sale.amountCents)}`}
      />
      <Line>Tu cliente lo escanea desde la app de su banco.</Line>
      {expiresAt ? (
        <Line testID="charge-qr-expiry">{`Vence a las ${timeFormatter.format(expiresAt)}`}</Line>
      ) : null}
      <Line testID="charge-qr-beneficiary">{sale.beneficiaryName}</Line>
      <Line>{`Cuenta ···· ${lastDigits(sale.maskedAccount)}`}</Line>
      <Line testID="charge-qr-reference">{sale.reference}</Line>
      <Line>Entrega el pedido solo cuando veas «Pago recibido».</Line>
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

export const Verifying = () => (
  <OutcomeMessage
    testID="charge-verifying"
    title="Comprobando con el banco"
    message="Todavía no hay confirmación. No cobres de nuevo ni entregues el pedido hasta ver «Pago recibido»."
    tone="warning"
  />
);

export const Received = ({ sale }: { sale: SaleSummary }) => {
  const colors = useColors();
  return (
    <View testID="charge-received" accessible style={styles.section}>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={textScale.display}
        style={[styles.title, { color: colors.success }]}
      >
        Pago recibido
      </Text>
      <AmountText testID="charge-received-amount" cents={sale.amountCents} size="large" />
      <Line>Confirmado por el banco. Ya puedes entregar el pedido.</Line>
    </View>
  );
};

export const UnderReview = () => (
  <OutcomeMessage
    testID="charge-review"
    title="En revisión"
    message="Llegó un pago que necesita revisión. No lo trates como recibido hasta que el equipo lo confirme."
    tone="warning"
  />
);

export const NotCurrent = () => (
  <OutcomeMessage
    testID="charge-not-current"
    title="Este QR ya no está vigente"
    message="Estamos comprobando si alguien alcanzó a pagarlo antes de permitir otro."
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
  title: { fontFamily: fonts.bold, fontSize: 26 },
  body: { fontFamily: fonts.regular, fontSize: 17 },
});
