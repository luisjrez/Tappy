import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/app-button';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

export const RestoringScreen = () => {
  const colors = useColors();
  return (
    <View
      testID="session-restoring"
      accessibilityLabel="Comprobando tu sesión"
      style={[styles.center, { backgroundColor: colors.canvas }]}
    >
      <ActivityIndicator color={colors.brand} size="large" />
    </View>
  );
};

type UnverifiedScreenProps = {
  onRetry: () => void;
  onUseAnotherAccount: () => void;
  onOpenHelp: () => void;
};

export const UnverifiedScreen = ({
  onRetry,
  onUseAnotherAccount,
  onOpenHelp,
}: UnverifiedScreenProps) => {
  const colors = useColors();
  return (
    <SafeAreaView
      testID="session-unverified"
      style={[styles.screen, { backgroundColor: colors.canvas }]}
    >
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={textScale.display}
        style={[styles.title, { color: colors.textPrimary }]}
      >
        No pudimos comprobar tu sesión
      </Text>
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.body, { color: colors.textSecondary }]}
      >
        Revisa tu internet. No mostraremos tus cobros hasta confirmar que sigues autorizado.
      </Text>
      <AppButton testID="session-retry" label="Reintentar" onPress={onRetry} />
      <AppButton
        testID="session-switch-account"
        label="Entrar con otra cuenta"
        variant="secondary"
        onPress={onUseAnotherAccount}
      />
      <AppButton testID="session-help" label="Ver ayuda" variant="secondary" onPress={onOpenHelp} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  screen: { flex: 1, padding: space[24], gap: space[16], justifyContent: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 26 },
  body: { fontFamily: fonts.regular, fontSize: 17 },
});
