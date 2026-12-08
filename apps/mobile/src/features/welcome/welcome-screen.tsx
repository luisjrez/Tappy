import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EnvironmentBadge } from '@/components/environment-badge';
import type { AppEnvironment } from '@/config/environment';
import { fonts, radius, space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

export const WelcomeScreen = ({ environment }: { environment: AppEnvironment | null }) => {
  const colors = useColors();
  const router = useRouter();
  const openHelp = () => router.push('/help');
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.brand }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.wordmark, { color: colors.onBrand }]}>tappy</Text>
        <EnvironmentBadge environment={environment} />
        <View style={styles.copy}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.onBrand }]}>
            Cobra con CoDi desde tu celular
          </Text>
          <Text style={[styles.body, { color: colors.onBrand }]}>
            Muestra un QR y tu cliente paga desde la app de su banco. Sin terminal y sin tarjetas.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={openHelp}
          style={[styles.action, { borderColor: colors.onBrand }]}
        >
          <Text style={[styles.actionText, { color: colors.onBrand }]}>¿Cómo funciona?</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, padding: space[24], gap: space[24], justifyContent: 'flex-end' },
  wordmark: { fontFamily: fonts.bold, fontSize: 28 },
  copy: { gap: space[12] },
  title: { fontFamily: fonts.bold, fontSize: 34, lineHeight: 40 },
  body: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 24 },
  action: {
    minHeight: 56,
    borderWidth: 1.5,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[16],
  },
  actionText: { fontFamily: fonts.semibold, fontSize: 17 },
});
