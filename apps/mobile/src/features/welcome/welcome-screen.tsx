import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EnvironmentBadge } from '@/components/environment-badge';
import type { AppEnvironment } from '@/config/environment';
import { brandSurface, fonts, radius, space, textScale } from '@/theme/tokens';

export const WelcomeScreen = ({ environment }: { environment: AppEnvironment | null }) => {
  const router = useRouter();
  const openHelp = () => router.push('/help');
  return (
    <SafeAreaView
      testID="welcome-screen"
      style={[styles.screen, { backgroundColor: brandSurface.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text
          maxFontSizeMultiplier={textScale.display}
          style={[styles.wordmark, { color: brandSurface.text }]}
        >
          tappy
        </Text>
        <EnvironmentBadge environment={environment} />
        <View style={styles.copy}>
          <Text
            testID="welcome-title"
            accessibilityRole="header"
            maxFontSizeMultiplier={textScale.display}
            style={[styles.title, { color: brandSurface.text }]}
          >
            Cobra con CoDi desde tu celular
          </Text>
          <Text
            testID="welcome-body"
            maxFontSizeMultiplier={textScale.body}
            style={[styles.body, { color: brandSurface.text }]}
          >
            Muestra un QR y tu cliente paga desde la app de su banco. Sin terminal y sin tarjetas.
          </Text>
        </View>
        <Pressable
          testID="welcome-help-button"
          accessibilityRole="button"
          onPress={openHelp}
          style={[styles.action, { borderColor: brandSurface.text }]}
        >
          <Text
            maxFontSizeMultiplier={textScale.body}
            style={[styles.actionText, { color: brandSurface.text }]}
          >
            ¿Cómo funciona?
          </Text>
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
  title: { fontFamily: fonts.bold, fontSize: 34 },
  body: { fontFamily: fonts.regular, fontSize: 17 },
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
