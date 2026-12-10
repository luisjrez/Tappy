import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { FormBand, FormBandNote } from '@/components/form-band';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { findHelpTopic, type HelpStep, type HelpTopic } from './topics';

const StepRow = ({ step, index }: { step: HelpStep; index: number }) => {
  const colors = useColors();
  return (
    <View testID={`help-step-${index + 1}`} accessible style={styles.step}>
      <View style={[styles.number, { backgroundColor: colors.brand }]}>
        <Text
          maxFontSizeMultiplier={textScale.body}
          style={[styles.numberText, { color: colors.onBrand }]}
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
          style={[styles.stepDetail, { color: colors.textSecondary }]}
        >
          {step.detail}
        </Text>
      </View>
    </View>
  );
};

const TopicNote = ({ note }: { note: string }) => {
  const colors = useColors();
  return (
    <View testID="help-compatibility" style={[styles.note, { borderTopColor: colors.border }]}>
      <AppIcon name="info" size={18} color={colors.warning} />
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.noteText, { color: colors.textSecondary }]}
      >
        {note}
      </Text>
    </View>
  );
};

type HelpTopicScreenProps = { topic: HelpTopic; onBack: () => void };

export const HelpTopicScreen = ({ topic, onBack }: HelpTopicScreenProps) => {
  const colors = useColors();
  return (
    <ScrollView
      testID="help-topic"
      style={{ backgroundColor: colors.canvas }}
      contentInsetAdjustmentBehavior="never"
    >
      <FormBand
        testID="help"
        title={topic.question}
        onBack={onBack}
        backLabel="Ayuda"
        titleSpacing={-0.8}
      >
        {topic.lead === undefined ? null : <FormBandNote>{topic.lead}</FormBandNote>}
      </FormBand>
      <View style={styles.body}>
        {topic.steps?.map((step, index) => (
          <StepRow key={step.title} step={step} index={index} />
        ))}
        {topic.answer === undefined ? null : (
          <Text
            testID={`support-answer-${topic.key}`}
            maxFontSizeMultiplier={textScale.body}
            style={[styles.answer, { color: colors.textPrimary }]}
          >
            {topic.answer}
          </Text>
        )}
        {topic.note === undefined ? null : <TopicNote note={topic.note} />}
      </View>
    </ScrollView>
  );
};

export const HelpTopicRoute = () => {
  const router = useRouter();
  const { topic: key } = useLocalSearchParams<{ topic: string }>();
  const topic = findHelpTopic(key);
  const goBack = () => router.back();
  return topic === null ? null : <HelpTopicScreen topic={topic} onBack={goBack} />;
};

const styles = StyleSheet.create({
  body: { gap: 22, paddingTop: 28, paddingHorizontal: space[24], paddingBottom: space[24] },
  step: { flexDirection: 'row', gap: 14 },
  number: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontFamily: fonts.bold, fontSize: 15 },
  stepCopy: { flex: 1, gap: 2 },
  stepTitle: { fontFamily: fonts.semibold, fontSize: 17 },
  stepDetail: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
  answer: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 24 },
  note: { flexDirection: 'row', gap: 10, paddingTop: 18, borderTopWidth: 1 },
  noteText: { flex: 1, fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
});
