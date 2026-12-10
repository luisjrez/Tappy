import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import type { PeriodSummary } from '@/api/summary';
import { AppButton } from '@/components/app-button';
import { BrandBand } from '@/components/brand-band';
import type { PeriodKind } from '@/domain/calendar-date';
import { failed, type Remote } from '@/lib/remote';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { TextButton } from '@/components/text-button';

import {
  DayList,
  isEmptySummary,
  PeriodTabs,
  SummaryDetails,
  SummaryEmpty,
  SummaryHero,
} from './summary-parts';

export type SummaryFailure = 'no_access' | 'unreachable';

const failureMessages: Record<SummaryFailure, string> = {
  no_access: 'Ya no tienes acceso a este comercio.',
  unreachable: 'No pudimos cargar el resumen. Revisa tu internet e intenta de nuevo.',
};

type SummaryViewProps = {
  state: Remote<PeriodSummary>;
  period: PeriodKind;
  failure: SummaryFailure;
  canGoForward: boolean;
  onSelectPeriod: (kind: PeriodKind) => void;
  onPrevious: () => void;
  onNext: () => void;
  onRetry: () => void;
  onStartCharge: () => void;
};

type PeriodLinksProps = { canGoForward: boolean; onPrevious: () => void; onNext: () => void };

const PeriodLinks = ({ canGoForward, onPrevious, onNext }: PeriodLinksProps) => {
  const colors = useColors();
  return (
    <View>
      <TextButton
        testID="summary-previous"
        label="Ver periodo anterior"
        color={colors.brand}
        onPress={onPrevious}
      />
      {canGoForward ? (
        <TextButton
          testID="summary-next"
          label="Ver periodo siguiente"
          color={colors.brand}
          onPress={onNext}
        />
      ) : null}
    </View>
  );
};

export const SummaryView = ({
  state,
  period,
  failure,
  canGoForward,
  onSelectPeriod,
  onPrevious,
  onNext,
  onRetry,
  onStartCharge,
}: SummaryViewProps) => {
  const colors = useColors();
  const current = !canGoForward;
  const empty = state.kind === 'ready' && isEmptySummary(state.data);
  return (
    <View>
      <BrandBand testID="summary-band" title="Resumen" underStatusBar deco={summaryDeco}>
        <PeriodTabs selected={period} onSelect={onSelectPeriod} />
        {state.kind === 'ready' ? <SummaryHero summary={state.data} current={current} /> : null}
      </BrandBand>
      <View
        testID={empty ? 'summary-empty-content' : undefined}
        style={empty ? styles.emptyContent : styles.content}
      >
        {state.kind === 'loading' ? (
          <ActivityIndicator testID="summary-loading" color={colors.brand} />
        ) : null}
        {failed(state) ? (
          <View testID="summary-error" style={styles.section}>
            <Text
              maxFontSizeMultiplier={textScale.body}
              style={[styles.body, { color: colors.textSecondary }]}
            >
              {failureMessages[failure]}
            </Text>
            <AppButton
              testID="summary-retry"
              label="Reintentar"
              variant="secondary"
              onPress={onRetry}
            />
          </View>
        ) : null}
        {state.kind === 'ready' && isEmptySummary(state.data) ? (
          <>
            <SummaryEmpty
              today={current && state.data.period === 'day'}
              onStartCharge={onStartCharge}
            />
            <PeriodLinks canGoForward={canGoForward} onPrevious={onPrevious} onNext={onNext} />
          </>
        ) : null}
        {state.kind === 'ready' && !isEmptySummary(state.data) ? (
          <>
            <SummaryDetails summary={state.data} />
            <View style={styles.navigation}>
              <AppButton
                testID="summary-previous"
                label="Periodo anterior"
                variant="secondary"
                onPress={onPrevious}
              />
              {canGoForward ? (
                <AppButton
                  testID="summary-next"
                  label="Periodo siguiente"
                  variant="secondary"
                  onPress={onNext}
                />
              ) : null}
            </View>
            {state.data.period === 'day' ? null : <DayList days={state.data.days} />}
          </>
        ) : null}
      </View>
    </View>
  );
};

const summaryDeco = { top: 120, opacity: 0.1 };

const styles = StyleSheet.create({
  content: { padding: space[24], gap: space[16] },
  emptyContent: { paddingTop: 16, paddingHorizontal: 28, paddingBottom: space[16], gap: 14 },
  section: { gap: space[12] },
  navigation: { gap: space[8] },
  body: { fontFamily: fonts.regular, fontSize: 15 },
});
