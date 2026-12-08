import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { useChargeRecoveryStore } from './pending';

export const chargeRecoveryKey: readonly string[] = ['charge-recovery'];

export const ActiveChargeBanner = () => {
  const colors = useColors();
  const router = useRouter();
  const store = useChargeRecoveryStore();
  const recovery = useQuery({
    queryKey: chargeRecoveryKey,
    enabled: store !== null,
    queryFn: async () => (store === null ? null : store.load()),
  });
  const saleId = recovery.data?.activeSaleId ?? null;
  if (saleId === null) {
    return null;
  }
  const resume = () => router.push({ pathname: '/charge/[saleId]', params: { saleId } });
  return (
    <View
      testID="active-charge-banner"
      style={[styles.banner, { borderColor: colors.brand, backgroundColor: colors.surface }]}
    >
      <Text maxFontSizeMultiplier={textScale.body} style={[styles.title, { color: colors.brand }]}>
        Tienes un cobro en curso
      </Text>
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.body, { color: colors.textSecondary }]}
      >
        Revisa su estado antes de cobrar de nuevo.
      </Text>
      <AppButton testID="active-charge-resume" label="Ver cobro" onPress={resume} />
    </View>
  );
};

const styles = StyleSheet.create({
  banner: { borderWidth: 1.5, borderRadius: radius.lg, padding: space[16], gap: space[12] },
  title: { fontFamily: fonts.bold, fontSize: 17 },
  body: { fontFamily: fonts.regular, fontSize: 16 },
});
