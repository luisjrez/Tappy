import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { describeBuild, installedBuild } from '@/config/build-info';
import { SupportTopics } from '@/features/support/support-screen';
import { fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

const steps = [
  { title: 'Creas el cobro en Tappy', detail: 'Con el monto y, si quieres, un concepto.' },
  {
    title: 'Tu cliente lo autoriza en su banco',
    detail: 'Tu cliente escanea el QR desde la app de su banco.',
  },
  {
    title: 'Tappy te confirma el pago',
    detail: 'Solo cuando el banco lo confirma ves «Pago recibido».',
  },
];

export const HelpScreen = () => {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      testID="help-screen"
      style={{ backgroundColor: colors.canvas }}
      contentContainerStyle={[styles.content, { paddingBottom: space[24] + insets.bottom }]}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text
        testID="help-title"
        accessibilityRole="header"
        maxFontSizeMultiplier={textScale.display}
        style={[styles.title, { color: colors.textPrimary }]}
      >
        ¿Qué es CoDi?
      </Text>
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.body, { color: colors.textSecondary }]}
      >
        Una forma de cobrar del Banco de México: tu cliente paga desde la app de su banco.
      </Text>
      {steps.map((step, index) => (
        <View key={step.title} testID={`help-step-${index + 1}`} style={styles.step} accessible>
          <View style={[styles.number, { backgroundColor: colors.subtle }]}>
            <Text
              maxFontSizeMultiplier={textScale.body}
              style={[styles.numberText, { color: colors.textPrimary }]}
            >
              {index + 1}
            </Text>
          </View>
          <View style={styles.stepCopy}>
            <Text
              maxFontSizeMultiplier={textScale.body}
              style={[styles.stepTitle, { color: colors.textPrimary }]}
            >
              {step.title}
            </Text>
            <Text
              maxFontSizeMultiplier={textScale.body}
              style={[styles.body, { color: colors.textSecondary }]}
            >
              {step.detail}
            </Text>
          </View>
        </View>
      ))}
      <Text
        testID="help-compatibility"
        maxFontSizeMultiplier={textScale.body}
        style={[styles.body, { color: colors.textSecondary }]}
      >
        No todos los bancos tienen CoDi activo. Si tu cliente no lo encuentra, puede pagar de otra
        forma.
      </Text>
      <SupportTopics />
      <Text
        testID="help-build"
        maxFontSizeMultiplier={textScale.body}
        style={[styles.build, { color: colors.textSecondary }]}
      >
        {describeBuild(installedBuild())}
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: space[24], gap: space[20] },
  title: { fontFamily: fonts.bold, fontSize: 28 },
  body: { fontFamily: fonts.regular, fontSize: 17 },
  build: { fontFamily: fonts.regular, fontSize: 13 },
  step: { flexDirection: 'row', gap: space[16] },
  number: {
    minWidth: 36,
    minHeight: 36,
    paddingHorizontal: space[8],
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontFamily: fonts.semibold, fontSize: 17 },
  stepCopy: { flex: 1, gap: space[4] },
  stepTitle: { fontFamily: fonts.semibold, fontSize: 17 },
});
