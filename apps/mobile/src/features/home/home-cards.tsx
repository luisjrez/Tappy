import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { SaleRow } from '@/api/history';
import { AppButton } from '@/components/app-button';
import { AppIcon } from '@/components/app-icon';
import { type RowMoment, SaleRowItem } from '@/components/sale-row';
import { formatMXN, spokenMXN } from '@/domain/money';
import { localDate } from '@/domain/history-days';
import { failed, type Remote } from '@/lib/remote';
import { brandSurface, fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import type { PendingSales } from './queries';

const AMOUNT_MIN_SCALE = 0.4;

export type TodayReceived = { receivedCents: number; transfers: number; updatedAt: number };

const updatedFormatter = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'America/Mexico_City',
  hour: 'numeric',
  minute: '2-digit',
});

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

const paymentsLabel = (count: number): string =>
  count === 1 ? '1 pago recibido' : `${count} pagos recibidos`;

const TransfersLine = ({ data }: { data: TodayReceived }) => {
  const payments = paymentsLabel(data.transfers);
  const updated = updatedFormatter.format(data.updatedAt);
  return (
    <View style={styles.heroLine}>
      <AppIcon name="circle-check" size={16} color={brandSurface.accent} />
      <Text
        testID="home-today-transfers"
        accessibilityLabel={`${payments}, actualizado a las ${updated}`}
        maxFontSizeMultiplier={textScale.body}
        style={styles.heroNote}
      >
        {`${payments} · ${updated}`}
      </Text>
    </View>
  );
};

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
        <TransfersLine data={state.data} />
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
      <AppIcon name="clock-3" size={20} color={colors.warning} />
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
      <AppIcon name="chevron-right" size={20} color={colors.textSecondary} />
    </Pressable>
  );
};

type RecentSalesCardProps = {
  today: string;
  state: Remote<SaleRow[]>;
  onRetry: () => void;
  onOpen: (saleId: string) => void;
  onOpenAll: () => void;
};

type RecentRowsProps = { rows: SaleRow[]; today: string; onOpen: (saleId: string) => void };

const recentMoment = (row: SaleRow, today: string): RowMoment =>
  localDate(row.createdAt) === today ? 'time' : 'date';

const RecentRows = ({ rows, today, onOpen }: RecentRowsProps) =>
  rows.length === 0 ? (
    <Note testID="home-recent-empty">Aún no hay cobros en este comercio.</Note>
  ) : (
    <View>
      {rows.map((row, index) => (
        <SaleRowItem
          key={row.id}
          testID={`home-recent-${row.id}`}
          statusTestID={`home-recent-status-${row.id}`}
          amountTestID={`home-recent-amount-${row.id}`}
          row={row}
          moment={recentMoment(row, today)}
          last={index === rows.length - 1}
          onOpen={onOpen}
        />
      ))}
    </View>
  );

export const RecentSalesCard = ({
  state,
  today,
  onRetry,
  onOpen,
  onOpenAll,
}: RecentSalesCardProps) => {
  const colors = useColors();
  return (
    <View style={styles.recent}>
      <View style={styles.recentHeader}>
        <Text
          testID="home-recent-title"
          accessibilityRole="header"
          maxFontSizeMultiplier={textScale.body}
          style={[styles.recentTitle, { color: colors.textPrimary }]}
        >
          Últimas operaciones
        </Text>
        <Pressable
          testID="home-recent-all"
          accessibilityRole="link"
          accessibilityLabel="Ver todo el historial"
          hitSlop={space[12]}
          onPress={onOpenAll}
        >
          <Text
            maxFontSizeMultiplier={textScale.body}
            style={[styles.recentLink, { color: colors.brand }]}
          >
            Ver todo
          </Text>
        </Pressable>
      </View>
      {state.kind === 'loading' ? <Loading testID="home-recent-loading" /> : null}
      {failed(state) ? <SectionFailure testID="home-recent" onRetry={onRetry} /> : null}
      {state.kind === 'ready' ? (
        <RecentRows rows={state.data} today={today} onOpen={onOpen} />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  section: { gap: space[12] },
  hero: { gap: space[4] },
  heroLabel: { fontFamily: fonts.medium, fontSize: 16, color: brandSurface.muted },
  heroAmount: {
    fontFamily: fonts.bold,
    fontSize: 46,
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
    color: brandSurface.text,
  },
  heroLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroNote: { flexShrink: 1, fontFamily: fonts.medium, fontSize: 15, color: brandSurface.muted },
  pending: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radius.md,
    paddingHorizontal: space[16],
  },
  pendingLabel: { flex: 1, fontFamily: fonts.medium, fontSize: 17 },
  pendingCount: { fontFamily: fonts.bold, fontSize: 18, fontVariant: ['tabular-nums'] },
  recent: { gap: 2, paddingTop: 6 },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[12],
    paddingBottom: space[4],
  },
  recentTitle: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 20 },
  recentLink: { fontFamily: fonts.semibold, fontSize: 16 },
  note: { fontFamily: fonts.regular, fontSize: 15 },
});
