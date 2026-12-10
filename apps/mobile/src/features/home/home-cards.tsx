import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { SaleRow } from '@/api/history';
import { AppButton } from '@/components/app-button';
import { AppSymbol } from '@/components/app-symbol';
import { SaleRowItem } from '@/components/sale-row';
import { formatMXN, spokenMXN } from '@/domain/money';
import { failed, type Remote } from '@/lib/remote';
import { brandSurface, fonts, radius, space, textScale, touchTarget } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import type { PendingSales } from './queries';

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

type TodayReceivedHeroProps = { state: Remote<TodayReceived>; onRetry: () => void };

export const TodayReceivedHero = ({ state, onRetry }: TodayReceivedHeroProps) => (
  <View style={styles.hero}>
    <Text maxFontSizeMultiplier={textScale.body} style={styles.heroLabel}>
      Recibido hoy
    </Text>
    {state.kind === 'loading' ? (
      <ActivityIndicator testID="home-today-loading" color={brandSurface.text} />
    ) : null}
    {failed(state) ? (
      <View testID="home-today-error" style={styles.section}>
        <Text maxFontSizeMultiplier={textScale.body} style={styles.heroNote}>
          No pudimos cargar lo recibido hoy. Revisa tu internet e intenta de nuevo.
        </Text>
        <AppButton
          testID="home-today-retry"
          label="Reintentar"
          variant="onBrand"
          onPress={onRetry}
        />
      </View>
    ) : null}
    {state.kind === 'ready' ? (
      <>
        <Text
          testID="home-today-received"
          accessibilityLabel={`Recibido hoy ${spokenMXN(state.data.receivedCents)}`}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={AMOUNT_MIN_SCALE}
          maxFontSizeMultiplier={textScale.display}
          style={styles.heroAmount}
        >
          {formatMXN(state.data.receivedCents)}
        </Text>
        <Text
          testID="home-today-updated"
          maxFontSizeMultiplier={textScale.body}
          style={styles.heroNote}
        >
          {`Actualizado a las ${updatedFormatter.format(state.data.updatedAt)} · Horario de Ciudad de México`}
        </Text>
      </>
    ) : null}
  </View>
);

const pendingLabel = ({ count, more }: PendingSales): string => (more ? `${count}+` : `${count}`);

type PendingSalesRowProps = { state: Remote<PendingSales>; onOpen: () => void };

export const PendingSalesRow = ({ state, onOpen }: PendingSalesRowProps) => {
  const colors = useColors();
  const count = state.kind === 'ready' ? pendingLabel(state.data) : null;
  return (
    <Pressable
      testID="home-pending"
      accessibilityRole="button"
      accessibilityLabel={count === null ? 'Pagos pendientes' : `Pagos pendientes: ${count}`}
      onPress={onOpen}
      style={[styles.pending, { backgroundColor: colors.subtle }]}
    >
      <AppSymbol
        name={{ ios: 'clock', android: 'schedule' }}
        size={20}
        tintColor={colors.warning}
      />
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.pendingLabel, { color: colors.textPrimary }]}
      >
        Pagos pendientes
      </Text>
      {count === null ? null : (
        <Text
          testID="home-pending-count"
          maxFontSizeMultiplier={textScale.body}
          style={[styles.pendingCount, { color: colors.textPrimary }]}
        >
          {count}
        </Text>
      )}
      <AppSymbol
        name={{ ios: 'chevron.right', android: 'chevron_right' }}
        size={16}
        tintColor={colors.textSecondary}
      />
    </Pressable>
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
          moment="date-time"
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
  hero: { gap: space[4] },
  heroLabel: { fontFamily: fonts.medium, fontSize: 17, color: brandSurface.text },
  heroAmount: {
    fontFamily: fonts.bold,
    fontSize: 44,
    fontVariant: ['tabular-nums'],
    color: brandSurface.text,
  },
  heroNote: { fontFamily: fonts.regular, fontSize: 15, color: brandSurface.text },
  pending: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    borderRadius: radius.lg,
    paddingHorizontal: space[16],
    paddingVertical: space[12],
  },
  pendingLabel: { flex: 1, fontFamily: fonts.medium, fontSize: 17 },
  pendingCount: { fontFamily: fonts.semibold, fontSize: 17, fontVariant: ['tabular-nums'] },
  note: { fontFamily: fonts.regular, fontSize: 15 },
});
