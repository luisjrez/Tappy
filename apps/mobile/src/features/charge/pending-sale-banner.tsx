import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { formatMXN } from '@/domain/money';
import { fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { usePendingSaleStore } from './pending';

export const pendingSaleKey: readonly string[] = ['pending-sale'];

export const PendingSaleBanner = () => {
  const colors = useColors();
  const router = useRouter();
  const store = usePendingSaleStore();
  const pending = useQuery({
    queryKey: pendingSaleKey,
    enabled: store !== null,
    queryFn: async () => (store === null ? null : store.load()),
  });
  if (!pending.data) {
    return null;
  }
  const resume = () => router.push({ pathname: '/charge/new', params: { resume: '1' } });
  return (
    <View
      testID="pending-sale-banner"
      style={[styles.banner, { borderColor: colors.warning, backgroundColor: colors.surface }]}
    >
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.title, { color: colors.warning }]}
      >
        {`Tienes un cobro sin confirmar de ${formatMXN(pending.data.body.amount_cents)}`}
      </Text>
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.body, { color: colors.textSecondary }]}
      >
        Revisa si se creó antes de cobrar de nuevo, para no duplicarlo.
      </Text>
      <AppButton testID="pending-sale-resume" label="Revisar cobro" onPress={resume} />
    </View>
  );
};

const styles = StyleSheet.create({
  banner: { borderWidth: 1.5, borderRadius: radius.lg, padding: space[16], gap: space[12] },
  title: { fontFamily: fonts.bold, fontSize: 17 },
  body: { fontFamily: fonts.regular, fontSize: 16 },
});
