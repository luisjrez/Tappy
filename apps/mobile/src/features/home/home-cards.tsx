import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import type { SaleRow } from '@/api/history';
import { AppButton } from '@/components/app-button';
import { SaleRowItem } from '@/components/sale-row';
import { formatMXN, spokenMXN } from '@/domain/money';
import { failed, type Remote } from '@/lib/remote';
import { fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

const AMOUNT_MIN_SCALE = 0.4;

export type TodayReceived = { receivedCents: number; updatedAt: number };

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

const Loading = ({ testID }: { testID: string }) => {
  const colors = useColors();
  return <ActivityIndicator testID={testID} color={colors.brand} />;
};

type TodayReceivedCardProps = { state: Remote<TodayReceived>; onRetry: () => void };

export const TodayReceivedCard = ({ state, onRetry }: TodayReceivedCardProps) => {
  const colors = useColors();
  return (
    <Section title="Recibido hoy">
      {state.kind === 'loading' ? <Loading testID="home-today-loading" /> : null}
      {failed(state) ? <SectionFailure testID="home-today" onRetry={onRetry} /> : null}
      {state.kind === 'ready' ? (
        <>
          <Text
            testID="home-today-received"
            accessibilityLabel={`Recibido hoy ${spokenMXN(state.data.receivedCents)}`}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={AMOUNT_MIN_SCALE}
            maxFontSizeMultiplier={textScale.display}
            style={[styles.amount, { color: colors.textPrimary }]}
          >
            {formatMXN(state.data.receivedCents)}
          </Text>
          <Note testID="home-today-updated">
            {`Actualizado a las ${updatedFormatter.format(state.data.updatedAt)} · Horario de Ciudad de México`}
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

type RecentSalesCardProps = {
  state: Remote<SaleRow[]>;
  onRetry: () => void;
  onOpen: (saleId: string) => void;
};

const RecentRows = ({ rows, onOpen }: { rows: SaleRow[]; onOpen: (saleId: string) => void }) =>
  rows.length === 0 ? (
    <Note testID="home-recent-empty">Aún no hay cobros en este comercio.</Note>
  ) : (
    <>
      <Note testID="home-recent-partial">{partialLabel(rows.length)}</Note>
      {rows.map((row) => (
        <SaleRowItem
          key={row.id}
          testID={`home-recent-${row.id}`}
          statusTestID={`home-recent-status-${row.id}`}
          amountTestID={`home-recent-amount-${row.id}`}
          row={row}
          onOpen={onOpen}
        />
      ))}
    </>
  );

export const RecentSalesCard = ({ state, onRetry, onOpen }: RecentSalesCardProps) => (
  <Section title="Cobros recientes">
    {state.kind === 'loading' ? <Loading testID="home-recent-loading" /> : null}
    {failed(state) ? <SectionFailure testID="home-recent" onRetry={onRetry} /> : null}
    {state.kind === 'ready' ? <RecentRows rows={state.data} onOpen={onOpen} /> : null}
  </Section>
);

const styles = StyleSheet.create({
  section: { gap: space[12] },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: space[16], gap: space[12] },
  heading: { fontFamily: fonts.semibold, fontSize: 18 },
  amount: { fontFamily: fonts.bold, fontSize: 34, fontVariant: ['tabular-nums'] },
  note: { fontFamily: fonts.regular, fontSize: 15 },
});
