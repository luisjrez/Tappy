import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import type { Merchant, MerchantSelection } from '@/domain/merchant-selection';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { useMerchantSelection } from './selected-merchant';

type MerchantGateProps = { children: (merchant: Merchant) => ReactNode };

const Message = ({ testID, children }: { testID?: string; children: string }) => {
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

type GateKind = 'loading' | 'failed' | 'none' | 'choose';

const GateState = ({
  kind,
  onRetry,
  onGoHome,
}: {
  kind: GateKind;
  onRetry: () => void;
  onGoHome: () => void;
}) => {
  const colors = useColors();
  switch (kind) {
    case 'loading':
      return <ActivityIndicator testID="merchant-loading" color={colors.brand} />;
    case 'failed':
      return (
        <View style={styles.section}>
          <Message>No pudimos cargar tus comercios. Revisa tu internet e intenta de nuevo.</Message>
          <AppButton
            testID="merchant-retry"
            label="Reintentar"
            variant="secondary"
            onPress={onRetry}
          />
        </View>
      );
    case 'none':
      return (
        <Message testID="merchant-none">
          Aún no tienes un comercio asignado. Pide a tu administrador que te agregue a uno.
        </Message>
      );
    case 'choose':
      return (
        <View style={styles.section}>
          <Message testID="merchant-required">
            Elige un comercio en Inicio para ver su información.
          </Message>
          <AppButton
            testID="merchant-required-home"
            label="Ir a Inicio"
            variant="secondary"
            onPress={onGoHome}
          />
        </View>
      );
  }
};

const gateKind = (pending: boolean, selection: MerchantSelection | null): GateKind => {
  if (pending) {
    return 'loading';
  }
  if (selection === null || selection.kind === 'selected') {
    return 'failed';
  }
  return selection.kind;
};

export const MerchantGate = ({ children }: MerchantGateProps) => {
  const colors = useColors();
  const router = useRouter();
  const { merchants, selection } = useMerchantSelection();
  const retry = () => {
    void merchants.refetch();
  };
  const goHome = () => router.navigate('/home');

  if (selection?.kind === 'selected') {
    return children(selection.merchant);
  }
  return (
    <View style={[styles.frame, { backgroundColor: colors.canvas }]}>
      <GateState
        kind={gateKind(merchants.isPending, selection)}
        onRetry={retry}
        onGoHome={goHome}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  frame: { flex: 1, padding: space[24] },
  section: { gap: space[12] },
  body: { fontFamily: fonts.regular, fontSize: 17 },
});
