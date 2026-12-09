import { StyleSheet, Text, View } from 'react-native';

import type { AppEnvironment } from '@/config/environment';
import { fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

const messageFor = (environment: AppEnvironment | null): string => {
  if (environment === null) {
    return 'Configuración no válida';
  }
  return environment.name === 'preview'
    ? 'Entorno de prueba · sin dinero real'
    : 'Entorno de desarrollo';
};

export const EnvironmentBadge = ({ environment }: { environment: AppEnvironment | null }) => {
  const colors = useColors();
  const tone = environment === null ? colors.error : colors.warning;
  return (
    <View
      testID="environment-badge"
      style={[styles.badge, { borderColor: tone, backgroundColor: colors.surface }]}
    >
      <Text
        testID="environment-badge-text"
        maxFontSizeMultiplier={textScale.body}
        style={[styles.text, { color: tone }]}
      >
        {messageFor(environment)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space[12],
    paddingVertical: space[4],
  },
  text: { fontFamily: fonts.semibold, fontSize: 14 },
});
