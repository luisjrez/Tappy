import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/app-button';
import { EnvironmentBadge } from '@/components/environment-badge';
import { TappyLogo } from '@/components/tappy-logo';
import { TappySymbol } from '@/components/tappy-symbol';
import { TextButton } from '@/components/text-button';
import type { AppEnvironment } from '@/config/environment';
import type { SignOutResult } from '@/session/session-manager';
import { brandSurface, fonts, space, textScale } from '@/theme/tokens';

import { WelcomeCards } from './welcome-cards';

const signOutNotices: Record<SignOutResult, string> = {
  revoked: 'Cerraste sesión.',
  expired: 'Tu sesión terminó. Vuelve a iniciar sesión.',
  local_only:
    'Saliste en este teléfono, pero no pudimos avisar al servidor. Tu sesión se cerrará sola cuando venza.',
};

type WelcomeScreenProps = {
  environment: AppEnvironment | null;
  lastSignOut?: SignOutResult | null;
};

const penStatusBar = 50;
const decoSize = 400;

export const WelcomeScreen = ({ environment, lastSignOut = null }: WelcomeScreenProps) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const openHelp = () => router.push({ pathname: '/help/[topic]', params: { topic: 'codi' } });
  const openLogin = () => router.push('/login');
  return (
    <View
      testID="welcome-screen"
      style={[styles.screen, { backgroundColor: brandSurface.background }]}
    >
      <View style={styles.deco}>
        <TappySymbol size={decoSize} color={brandSurface.text} />
      </View>
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, penStatusBar) + space[12],
            paddingBottom: Math.max(insets.bottom, space[24]),
          },
        ]}
      >
        <TappyLogo testID="welcome-logo" color={brandSurface.text} size="hero" />
        <EnvironmentBadge environment={environment} />
        {lastSignOut === null ? null : (
          <Text
            testID="session-notice"
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={textScale.body}
            style={styles.notice}
          >
            {signOutNotices[lastSignOut]}
          </Text>
        )}
        <View style={styles.spacer} />
        <WelcomeCards />
        <View style={styles.actions}>
          <AppButton
            testID="welcome-login-button"
            label="Iniciar sesión"
            variant="inverse"
            onPress={openLogin}
          />
          <TextButton testID="welcome-help-button" label="¿Cómo funciona?" onPress={openHelp} />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: 'hidden' },
  deco: { position: 'absolute', left: 110, top: 110, opacity: 0.1 },
  content: { flexGrow: 1, paddingHorizontal: space[24], gap: 14 },
  spacer: { flex: 1 },
  actions: { gap: 14, paddingTop: 30 },
  notice: { fontFamily: fonts.medium, fontSize: 16, color: brandSurface.text },
});
