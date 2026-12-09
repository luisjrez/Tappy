import { StyleSheet, Text, View } from 'react-native';

import type { SaleException, SaleSummary, Transfer } from '@/api/sales';
import { incidentLabel } from '@/domain/incident';
import { formatMXN } from '@/domain/money';
import { fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

const dateTime = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'America/Mexico_City',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});

const transferCount = (count: number): string =>
  `${count} ${count === 1 ? 'transferencia' : 'transferencias'}`;

const Row = ({ testID, label, value }: { testID: string; label: string; value: string }) => {
  const colors = useColors();
  return (
    <View testID={testID} accessible style={styles.row}>
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.label, { color: colors.textSecondary }]}
      >
        {label}
      </Text>
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.value, { color: colors.textPrimary }]}
      >
        {value}
      </Text>
    </View>
  );
};

const TransferRow = ({ transfer, index }: { transfer: Transfer; index: number }) => {
  const when = transfer.occurredAt ?? transfer.receivedAt;
  const dated = transfer.datedBy === 'reception' ? ' · fecha de recepción' : '';
  return (
    <Row
      testID={`ledger-transfer-${index}`}
      label={`${dateTime.format(new Date(when))}${dated}`}
      value={formatMXN(transfer.amountCents)}
    />
  );
};

const IncidentRow = ({ incident, index }: { incident: SaleException; index: number }) => {
  const colors = useColors();
  const amounts = [
    incident.expectedAmountCents === null
      ? null
      : `Esperado ${formatMXN(incident.expectedAmountCents)}`,
    incident.receivedAmountCents === null
      ? null
      : `recibido ${formatMXN(incident.receivedAmountCents)}`,
  ].filter((part): part is string => part !== null);
  return (
    <View
      testID={`ledger-incident-${index}`}
      accessible
      style={[styles.incident, { borderColor: colors.warning }]}
    >
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.value, { color: colors.warning }]}
      >
        {incidentLabel(incident.reason)}
      </Text>
      {amounts.length > 0 ? (
        <Text
          maxFontSizeMultiplier={textScale.body}
          style={[styles.label, { color: colors.textSecondary }]}
        >
          {amounts.join(', ')}
        </Text>
      ) : null}
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.label, { color: colors.textSecondary }]}
      >
        {incident.resolvedAt === null ? 'En revisión' : 'Resuelta'}
      </Text>
    </View>
  );
};

export const ChargeLedger = ({ sale }: { sale: SaleSummary }) => {
  const colors = useColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Row testID="ledger-expected" label="Monto del cobro" value={formatMXN(sale.amountCents)} />
      <Row
        testID="ledger-received"
        label="Recibido en la cuenta"
        value={formatMXN(sale.confirmedAmountCents)}
      />
      <Row
        testID="ledger-transfers"
        label="Pagos recibidos"
        value={transferCount(sale.transfers.length)}
      />
      <Row
        testID="ledger-coverage"
        label="Cobertura"
        value={sale.covered ? 'Cubierto con el monto exacto' : 'Sin cubrir'}
      />
      {sale.transfers.map((transfer, index) => (
        <TransferRow key={`${transfer.receivedAt}-${index}`} transfer={transfer} index={index} />
      ))}
      {sale.exceptions.map((incident, index) => (
        <IncidentRow key={incident.id} incident={incident} index={index} />
      ))}
      {sale.exceptions.length > 0 ? (
        <Text
          testID="ledger-help"
          maxFontSizeMultiplier={textScale.body}
          style={[styles.label, { color: colors.textSecondary }]}
        >
          {`Tu administrador revisará este cobro. Si escribes a soporte, menciona la referencia ${sale.reference}.`}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.lg, padding: space[16], gap: space[12] },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: space[12], flexWrap: 'wrap' },
  incident: { borderLeftWidth: 3, paddingLeft: space[12], gap: space[4] },
  label: { fontFamily: fonts.regular, fontSize: 16, flexShrink: 1 },
  value: { fontFamily: fonts.semibold, fontSize: 16, fontVariant: ['tabular-nums'] },
});
