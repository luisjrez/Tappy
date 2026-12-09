import { Redirect, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { AppButton } from '@/components/app-button';
import { useSession } from '@/session/session-context';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

export const HomeScreen = () => {
  const colors = useColors();
  const router = useRouter();
  const { state, signOut } = useSession();
  if (state.status !== 'signed_in') {
    return <Redirect href="/" />;
  }
  const leave = async () => {
    await signOut();
    if (router.canDismiss()) {
      router.dismissAll();
    }
    router.replace('/');
  };
  const handleSignOut = () => {
    void leave();
  };
  return (
    <ScrollView
      testID="home-screen"
      style={{ backgroundColor: colors.canvas }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={textScale.display}
        style={[styles.title, { color: colors.textPrimary }]}
      >
        Hola
      </Text>
      <Text
        testID="home-identity"
        maxFontSizeMultiplier={textScale.body}
        style={[styles.body, { color: colors.textSecondary }]}
      >
        Entraste como operador: {state.identity.email}
      </Text>
      <AppButton
        testID="home-sign-out"
        label="Cerrar sesión"
        variant="secondary"
        onPress={handleSignOut}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: space[24], gap: space[16] },
  title: { fontFamily: fonts.bold, fontSize: 28 },
  body: { fontFamily: fonts.regular, fontSize: 17 },
});
