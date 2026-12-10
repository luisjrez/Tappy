import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { problemKind } from '@/api/problem';
import { AppButton } from '@/components/app-button';
import type { Merchant } from '@/domain/merchant-selection';
import { lastDigits, receiverStatus } from '@/domain/receiver-status';
import { fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { useReceiver } from './queries';
import { useMerchantSelection } from './selected-merchant';

const Body = ({ testID, children }: { testID?: string; children: string }) => {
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

const LoadFailure = ({ testID, onRetry }: { testID: string; onRetry: () => void }) => (
  <View style={styles.section}>
    <Body>No pudimos cargar la información. Revisa tu internet e intenta de nuevo.</Body>
    <AppButton testID={testID} label="Reintentar" variant="secondary" onPress={onRetry} />
  </View>
);

const ReceiverCard = ({ merchant }: { merchant: Merchant }) => {
  const colors = useColors();
  const router = useRouter();
  const startCharge = () =>
    router.push({ pathname: '/charge/new', params: { merchantId: merchant.id } });
  const receiver = useReceiver(merchant.id);
  const removed =
    problemKind(receiver.error) === 'not_found' || problemKind(receiver.error) === 'forbidden';

  const retry = () => {
    void receiver.refetch();
  };

  if (receiver.isPending || removed) {
    return <ActivityIndicator testID="receiver-loading" color={colors.brand} />;
  }
  if (receiver.isError) {
    return <LoadFailure testID="receiver-retry" onRetry={retry} />;
  }
  const status = receiverStatus(receiver.data);
  const tone = status.canCharge ? colors.success : colors.warning;
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {receiver.data.kind === 'configured' ? (
        <View style={styles.section}>
          <Body>Cuenta que recibe</Body>
          <Text
            testID="receiver-beneficiary"
            maxFontSizeMultiplier={textScale.body}
            style={[styles.value, { color: colors.textPrimary }]}
          >
            {receiver.data.receiver.beneficiaryName}
          </Text>
          <Text
            testID="receiver-account"
            accessibilityLabel={`Cuenta terminada en ${lastDigits(receiver.data.receiver.maskedAccount)}`}
            maxFontSizeMultiplier={textScale.body}
            style={[styles.value, { color: colors.textPrimary }]}
          >
            {`···· ${lastDigits(receiver.data.receiver.maskedAccount)}`}
          </Text>
        </View>
      ) : null}
      <View testID="receiver-status" accessible style={styles.section}>
        <Text maxFontSizeMultiplier={textScale.body} style={[styles.status, { color: tone }]}>
          {status.title}
        </Text>
        <Body>{status.message}</Body>
      </View>
      {status.canCharge ? (
        <AppButton testID="home-new-charge" label="Nuevo cobro" onPress={startCharge} />
      ) : null}
    </View>
  );
};

export const MerchantPanel = ({ nameShown = true }: { nameShown?: boolean }) => {
  const colors = useColors();
  const { merchants, selection, choose, startChanging } = useMerchantSelection();
  const retry = () => {
    void merchants.refetch();
  };

  if (merchants.isPending) {
    return <ActivityIndicator testID="merchant-loading" color={colors.brand} />;
  }
  if (merchants.isError || selection === null) {
    return <LoadFailure testID="merchant-retry" onRetry={retry} />;
  }

  switch (selection.kind) {
    case 'none':
      return (
        <Body testID="merchant-none">
          Aún no tienes un comercio asignado. Pide a tu administrador que te agregue a uno para
          empezar a cobrar.
        </Body>
      );
    case 'choose':
      return (
        <View testID="merchant-choose" style={styles.section}>
          <Body>¿Para qué comercio vas a cobrar?</Body>
          {selection.merchants.map((merchant) => (
            <MerchantOption key={merchant.id} merchant={merchant} onChoose={choose} />
          ))}
        </View>
      );
    case 'selected':
      return (
        <View style={styles.section}>
          {nameShown ? (
            <Text
              testID="merchant-name"
              accessibilityRole="header"
              maxFontSizeMultiplier={textScale.display}
              style={[styles.merchant, { color: colors.textPrimary }]}
            >
              {selection.merchant.name}
            </Text>
          ) : null}
          {merchants.data.length > 1 ? (
            <AppButton
              testID="merchant-change"
              label="Cambiar comercio"
              variant="secondary"
              onPress={startChanging}
            />
          ) : null}
          <ReceiverCard key={selection.merchant.id} merchant={selection.merchant} />
        </View>
      );
  }
};

type MerchantOptionProps = {
  merchant: Merchant;
  onChoose: (id: string) => void;
};

const MerchantOption = ({ merchant, onChoose }: MerchantOptionProps) => {
  const choose = () => onChoose(merchant.id);
  return (
    <AppButton
      testID={`merchant-option-${merchant.id}`}
      label={merchant.name}
      variant="secondary"
      onPress={choose}
    />
  );
};

const styles = StyleSheet.create({
  section: { gap: space[8] },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: space[16], gap: space[16] },
  body: { fontFamily: fonts.regular, fontSize: 17 },
  value: { fontFamily: fonts.semibold, fontSize: 17, fontVariant: ['tabular-nums'] },
  status: { fontFamily: fonts.bold, fontSize: 18 },
  merchant: { fontFamily: fonts.bold, fontSize: 24 },
});
