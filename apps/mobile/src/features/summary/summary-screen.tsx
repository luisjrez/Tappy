import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { problemKind } from '@/api/problem';
import { AppButton } from '@/components/app-button';
import type { PeriodKind } from '@/domain/calendar-date';
import type { Merchant } from '@/domain/merchant-selection';
import { MerchantGate } from '@/features/merchant/merchant-gate';
import { RestoringScreen } from '@/features/session/session-status-screen';
import { useSession } from '@/session/session-context';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { currentPeriod, nextPeriod, type PeriodCursor, previousPeriod } from './period-navigation';
import { usePeriodSummary } from './queries';
import { DayList, PeriodTabs, periodOptions, SummaryTotals } from './summary-parts';

const initialPeriod = (value: unknown): PeriodKind =>
  periodOptions.find((option) => option.kind === value)?.kind ?? 'day';

type SummaryContentProps = { merchantId: string; initialKind: PeriodKind };

const SummaryContent = ({ merchantId, initialKind }: SummaryContentProps) => {
  const colors = useColors();
  const [cursor, setCursor] = useState<PeriodCursor>(() => currentPeriod(initialKind));
  const [refreshing, setRefreshing] = useState(false);
  const summary = usePeriodSummary({
    merchantId,
    period: cursor.period,
    date: cursor.date,
  });

  const selectPeriod = (kind: PeriodKind) => setCursor(currentPeriod(kind));
  const retry = () => {
    void summary.refetch();
  };
  const refresh = async () => {
    setRefreshing(true);
    await summary.refetch();
    setRefreshing(false);
  };
  const handleRefresh = () => {
    void refresh();
  };
  const goBack = () => {
    if (summary.data) {
      setCursor(previousPeriod(cursor, summary.data.start));
    }
  };
  const goForward = () => {
    if (summary.data) {
      setCursor(nextPeriod(cursor, summary.data.end));
    }
  };
  const errorMessage =
    problemKind(summary.error) === 'not_found'
      ? 'Ya no tienes acceso a este comercio.'
      : 'No pudimos cargar el resumen. Revisa tu internet e intenta de nuevo.';

  return (
    <ScrollView
      testID="summary-screen"
      style={{ backgroundColor: colors.canvas }}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={colors.brand}
          colors={[colors.brand]}
        />
      }
    >
      <PeriodTabs selected={cursor.period} onSelect={selectPeriod} />
      {summary.isPending ? (
        <ActivityIndicator testID="summary-loading" color={colors.brand} />
      ) : null}
      {summary.isError ? (
        <View testID="summary-error" style={styles.section}>
          <Text
            maxFontSizeMultiplier={textScale.body}
            style={[styles.body, { color: colors.textSecondary }]}
          >
            {errorMessage}
          </Text>
          <AppButton
            testID="summary-retry"
            label="Reintentar"
            variant="secondary"
            onPress={retry}
          />
        </View>
      ) : null}
      {summary.data ? (
        <>
          <SummaryTotals summary={summary.data} />
          <View style={styles.navigation}>
            <AppButton
              testID="summary-previous"
              label="Periodo anterior"
              variant="secondary"
              onPress={goBack}
            />
            {cursor.stepsBack > 0 ? (
              <AppButton
                testID="summary-next"
                label="Periodo siguiente"
                variant="secondary"
                onPress={goForward}
              />
            ) : null}
          </View>
          {summary.data.period === 'day' ? null : <DayList days={summary.data.days} />}
        </>
      ) : null}
    </ScrollView>
  );
};

export const SummaryScreen = () => {
  const params = useLocalSearchParams();
  const { state } = useSession();
  const initialKind = initialPeriod(params.period);
  const renderSummary = (merchant: Merchant) => (
    <SummaryContent key={merchant.id} merchantId={merchant.id} initialKind={initialKind} />
  );
  if (state.status === 'restoring') {
    return <RestoringScreen />;
  }
  if (state.status !== 'signed_in') {
    return <Redirect href="/" />;
  }
  return <MerchantGate>{renderSummary}</MerchantGate>;
};

const styles = StyleSheet.create({
  content: { padding: space[24], gap: space[16] },
  section: { gap: space[12] },
  navigation: { gap: space[8] },
  body: { fontFamily: fonts.regular, fontSize: 15 },
});
