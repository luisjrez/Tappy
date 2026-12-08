import { Redirect } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { useSession } from '@/session/session-context';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

export const HomeScreen = () => {
  const colors = useColors();
  const { current } = useSession();
  if (current === null) {
    return <Redirect href="/" />;
  }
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
        Entraste como operador: {current.identity.email}
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: space[24], gap: space[12] },
  title: { fontFamily: fonts.bold, fontSize: 28 },
  body: { fontFamily: fonts.regular, fontSize: 17 },
});
