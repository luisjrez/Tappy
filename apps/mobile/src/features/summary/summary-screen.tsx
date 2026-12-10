import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView } from 'react-native';

import { problemKind } from '@/api/problem';
import type { PeriodKind } from '@/domain/calendar-date';
import type { Merchant } from '@/domain/merchant-selection';
import { MerchantGate } from '@/features/merchant/merchant-gate';
import { RestoringScreen } from '@/features/session/session-status-screen';
import { useSession } from '@/session/session-context';
import { remoteOf } from '@/lib/remote';
import { useColors } from '@/theme/use-colors';

import { currentPeriod, nextPeriod, type PeriodCursor, previousPeriod } from './period-navigation';
import { usePeriodSummary } from './queries';
import { periodOptions } from './summary-parts';
import { SummaryView } from './summary-view';

const initialPeriod = (value: unknown): PeriodKind =>
  periodOptions.find((option) => option.kind === value)?.kind ?? 'day';

type SummaryContentProps = { merchantId: string; initialKind: PeriodKind };

const SummaryContent = ({ merchantId, initialKind }: SummaryContentProps) => {
  const colors = useColors();
  const router = useRouter();
  const [cursor, setCursor] = useState<PeriodCursor>(() => currentPeriod(initialKind));
  const [refreshing, setRefreshing] = useState(false);
  const summary = usePeriodSummary({
    merchantId,
    period: cursor.period,
    date: cursor.date,
  });

  const selectPeriod = (kind: PeriodKind) => setCursor(currentPeriod(kind));
  const startCharge = () => router.push('/charge/new');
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
  return (
    <ScrollView
      testID="summary-screen"
      style={{ backgroundColor: colors.canvas }}
      contentInsetAdjustmentBehavior="never"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={colors.brand}
          colors={[colors.brand]}
        />
      }
    >
      <SummaryView
        state={remoteOf(summary)}
        period={cursor.period}
        failure={problemKind(summary.error) === 'not_found' ? 'no_access' : 'unreachable'}
        canGoForward={cursor.stepsBack > 0}
        onSelectPeriod={selectPeriod}
        onPrevious={goBack}
        onNext={goForward}
        onRetry={retry}
        onStartCharge={startCharge}
      />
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
