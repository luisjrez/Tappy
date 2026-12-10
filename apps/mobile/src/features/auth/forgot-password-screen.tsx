import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { type ResetRequestFailure, requestPasswordReset } from '@/api/password-reset';
import { AppButton } from '@/components/app-button';
import { FormBand, FormBandNote } from '@/components/form-band';
import { ScreenScrollView } from '@/components/screen-scroll-view';
import { TextField } from '@/components/text-field';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { LinkRequestedNotice } from './recovery-notice';

type RequestPhase = 'editing' | 'sending' | 'sent';

const failureMessages = {
  invalid_email: 'Escribe tu correo completo.',
  network: 'Sin conexión. Revisa tu conexión e intenta de nuevo.',
  unavailable: 'No pudimos enviar la solicitud. Intenta de nuevo en unos minutos.',
} satisfies Record<ResetRequestFailure, string>;

export const ForgotPasswordScreen = ({ apiUrl }: { apiUrl: string }) => {
  const colors = useColors();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [phase, setPhase] = useState<RequestPhase>('editing');
  const [error, setError] = useState<string | null>(null);
  const canSubmit = email.trim() !== '' && phase === 'editing';

  const submit = async () => {
    if (!canSubmit) {
      return;
    }
    setPhase('sending');
    setError(null);
    const result = await requestPasswordReset(apiUrl, email.trim());
    if (result.ok) {
      setEmail('');
      setPhase('sent');
      return;
    }
    setError(failureMessages[result.kind]);
    setPhase('editing');
  };

  const handleSubmit = () => {
    void submit();
  };
  const backToLogin = () => router.replace('/login');
  const goBack = () => router.back();

  return (
    <ScreenScrollView
      style={[styles.screen, { backgroundColor: colors.canvas }]}
      contentContainerStyle={styles.content}
      insetBehavior="never"
      bottomGap={0}
    >
      <FormBand testID="forgot" title="Recupera tu acceso" onBack={goBack}>
        {phase === 'sent' ? null : (
          <FormBandNote>
            Escribe el correo de tu cuenta de operador y te enviaremos un enlace.
          </FormBandNote>
        )}
      </FormBand>
      <View style={styles.body}>
        {phase === 'sent' ? (
          <LinkRequestedNotice onAction={backToLogin} />
        ) : (
          <>
            <TextField
              testID="forgot-email"
              label="Correo"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="username"
              returnKeyType="send"
              onSubmitEditing={handleSubmit}
              editable={phase === 'editing'}
            />
            {error ? (
              <Text
                testID="forgot-error"
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
                maxFontSizeMultiplier={textScale.body}
                style={[styles.error, { color: colors.error }]}
              >
                {error}
              </Text>
            ) : null}
            <View style={styles.spacer} />
            <AppButton
              testID="forgot-submit"
              label={phase === 'sending' ? 'Enviando…' : 'Enviar enlace'}
              onPress={handleSubmit}
              disabled={!canSubmit}
            />
          </>
        )}
      </View>
    </ScreenScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1 },
  body: { flex: 1, gap: 18, paddingTop: space[24], paddingHorizontal: space[20] },
  spacer: { flex: 1 },
  error: { fontFamily: fonts.medium, fontSize: 16 },
});
