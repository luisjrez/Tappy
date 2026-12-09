import { useRef } from 'react';
import { StyleSheet, Text, type TextInputInstance, View } from 'react-native';

import { AmountText } from '@/components/amount-text';
import { AppButton } from '@/components/app-button';
import { TextField } from '@/components/text-field';
import { lastDigits } from '@/domain/receiver-status';
import { fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

type CaptureFormProps = {
  amount: string;
  concept: string;
  amountError?: string;
  conceptError?: string;
  onAmountChange: (value: string) => void;
  onConceptChange: (value: string) => void;
  onReview: () => void;
};

export const CaptureForm = ({
  amount,
  concept,
  amountError,
  conceptError,
  onAmountChange,
  onConceptChange,
  onReview,
}: CaptureFormProps) => {
  const conceptInput = useRef<TextInputInstance>(null);
  const focusConcept = () => conceptInput.current?.focus();
  const canReview = amount.trim() !== '';
  const reviewFromKeyboard = () => {
    if (canReview) {
      onReview();
    }
  };
  return (
    <View style={styles.section}>
      <TextField
        testID="charge-amount"
        label="¿Cuánto vas a cobrar? (MXN)"
        value={amount}
        onChangeText={onAmountChange}
        keyboardType="decimal-pad"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={focusConcept}
        error={amountError}
      />
      <TextField
        ref={conceptInput}
        testID="charge-concept"
        label="Concepto (opcional)"
        value={concept}
        onChangeText={onConceptChange}
        autoCapitalize="sentences"
        returnKeyType="done"
        onSubmitEditing={reviewFromKeyboard}
        error={conceptError}
      />
      <AppButton
        testID="charge-review"
        label="Revisar cobro"
        onPress={onReview}
        disabled={!canReview}
      />
    </View>
  );
};

export type Payee = {
  beneficiaryName: string;
  maskedAccount: string;
};

type ReviewCardProps = {
  amountCents: number;
  concept: string | null;
  payee: Payee | null;
};

export const ReviewCard = ({ amountCents, concept, payee }: ReviewCardProps) => {
  const colors = useColors();
  const configured = payee;
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <AmountText testID="review-amount" cents={amountCents} size="large" />
      <Text
        testID="review-concept"
        maxFontSizeMultiplier={textScale.body}
        style={[styles.body, { color: colors.textSecondary }]}
      >
        {concept ?? 'Sin concepto'}
      </Text>
      {configured === null ? null : (
        <View style={styles.section}>
          <Text
            maxFontSizeMultiplier={textScale.body}
            style={[styles.body, { color: colors.textSecondary }]}
          >
            El pago llega a
          </Text>
          <Text
            testID="review-beneficiary"
            maxFontSizeMultiplier={textScale.body}
            style={[styles.value, { color: colors.textPrimary }]}
          >
            {configured.beneficiaryName}
          </Text>
          <Text
            testID="review-account"
            accessibilityLabel={`Cuenta terminada en ${lastDigits(configured.maskedAccount)}`}
            maxFontSizeMultiplier={textScale.body}
            style={[styles.value, { color: colors.textPrimary }]}
          >
            {`···· ${lastDigits(configured.maskedAccount)}`}
          </Text>
        </View>
      )}
    </View>
  );
};

type OutcomeMessageProps = {
  testID: string;
  title: string;
  message: string;
  tone: 'warning' | 'error';
};

export const OutcomeMessage = ({ testID, title, message, tone }: OutcomeMessageProps) => {
  const colors = useColors();
  const color = tone === 'warning' ? colors.warning : colors.error;
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={styles.section}
    >
      <Text maxFontSizeMultiplier={textScale.body} style={[styles.title, { color }]}>
        {title}
      </Text>
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.body, { color: colors.textSecondary }]}
      >
        {message}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  section: { gap: space[12] },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: space[16], gap: space[16] },
  body: { fontFamily: fonts.regular, fontSize: 17 },
  value: { fontFamily: fonts.semibold, fontSize: 17, fontVariant: ['tabular-nums'] },
  title: { fontFamily: fonts.bold, fontSize: 18 },
});
