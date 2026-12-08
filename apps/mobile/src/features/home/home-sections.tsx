import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { SaleRowItem } from '@/components/sale-row';
import { formatMXN, spokenMXN } from '@/domain/money';
import { useMerchantSelection } from '@/features/merchant/selected-merchant';
import { usePeriodSummary } from '@/features/summary/queries';
import { fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { useRecentSales } from './queries';

const updatedFormatter = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'America/Mexico_City',
  hour: 'numeric',
  minute: '2-digit',
});

const Section = ({ title, children }: { title: string; children: ReactNode }) => {
  const colors = useColors();
  return (
    <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.surface }]}>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={textScale.body}
        style={[styles.heading, { color: colors.textPrimary }]}
      >
        {title}
      </Text>
      {children}
    </View>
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

const SectionFailure = ({ testID, onRetry }: { testID: string; onRetry: () => void }) => (
  <View testID={`${testID}-error`} style={styles.section}>
    <Note>No pudimos cargar esta sección. Revisa tu internet e intenta de nuevo.</Note>
    <AppButton
      testID={`${testID}-retry`}
      label="Reintentar"
      variant="secondary"
      onPress={onRetry}
    />
  </View>
);

const TodayReceived = ({ merchantId }: { merchantId: string }) => {
  const colors = useColors();
  const today = usePeriodSummary({ merchantId, period: 'day', date: null });
  const retry = () => {
    void today.refetch();
  };
  return (
    <Section title="Recibido hoy">
      {today.isPending ? (
        <ActivityIndicator testID="home-today-loading" color={colors.brand} />
      ) : null}
      {today.isError ? <SectionFailure testID="home-today" onRetry={retry} /> : null}
      {today.data ? (
        <>
          <Text
            testID="home-today-received"
            accessibilityLabel={`Recibido hoy ${spokenMXN(today.data.counts.received_amount_cents)}`}
            maxFontSizeMultiplier={textScale.display}
            style={[styles.amount, { color: colors.textPrimary }]}
          >
            {formatMXN(today.data.counts.received_amount_cents)}
          </Text>
          <Note testID="home-today-updated">
            {`Actualizado a las ${updatedFormatter.format(today.dataUpdatedAt)} · Horario de Ciudad de México`}
          </Note>
        </>
      ) : null}
    </Section>
  );
};

const partialLabel = (count: number): string =>
  count === 1
    ? 'Último cobro; no es un total del día. Ve todos en Historial.'
    : `Últimos ${count} cobros; no es un total del día. Ve todos en Historial.`;

const RecentSales = ({ merchantId }: { merchantId: string }) => {
  const colors = useColors();
  const router = useRouter();
  const recent = useRecentSales(merchantId);
  const retry = () => {
    void recent.refetch();
  };
  const openSale = (saleId: string) =>
    router.push({ pathname: '/charge/[saleId]', params: { saleId } });
  return (
    <Section title="Cobros recientes">
      {recent.isPending ? (
        <ActivityIndicator testID="home-recent-loading" color={colors.brand} />
      ) : null}
      {recent.isError ? <SectionFailure testID="home-recent" onRetry={retry} /> : null}
      {recent.data && recent.data.length === 0 ? (
        <Note testID="home-recent-empty">Aún no hay cobros en este comercio.</Note>
      ) : null}
      {recent.data && recent.data.length > 0 ? (
        <>
          <Note testID="home-recent-partial">{partialLabel(recent.data.length)}</Note>
          {recent.data.map((row) => (
            <SaleRowItem
              key={row.id}
              testID={`home-recent-${row.id}`}
              statusTestID={`home-recent-status-${row.id}`}
              amountTestID={`home-recent-amount-${row.id}`}
              row={row}
              onOpen={openSale}
            />
          ))}
        </>
      ) : null}
    </Section>
  );
};

export const HomeSections = () => {
  const { selection } = useMerchantSelection();
  if (selection?.kind !== 'selected') {
    return null;
  }
  return (
    <View key={selection.merchant.id} style={styles.sections}>
      <TodayReceived merchantId={selection.merchant.id} />
      <RecentSales merchantId={selection.merchant.id} />
    </View>
  );
};

const styles = StyleSheet.create({
  sections: { gap: space[16] },
  section: { gap: space[12] },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: space[16], gap: space[12] },
  heading: { fontFamily: fonts.semibold, fontSize: 18 },
  amount: { fontFamily: fonts.bold, fontSize: 34, fontVariant: ['tabular-nums'] },
  note: { fontFamily: fonts.regular, fontSize: 15 },
});
