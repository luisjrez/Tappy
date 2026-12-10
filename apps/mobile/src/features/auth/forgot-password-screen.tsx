import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { type ResetRequestFailure, requestPasswordReset } from '@/api/password-reset';
import { AppButton } from '@/components/app-button';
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

  return (
    <ScreenScrollView
      style={[styles.screen, { backgroundColor: colors.canvas }]}
      contentContainerStyle={styles.content}
    >
      {phase === 'sent' ? (
        <LinkRequestedNotice onAction={backToLogin} />
      ) : (
        <>
          <Text
            testID="forgot-title"
            accessibilityRole="header"
            maxFontSizeMultiplier={textScale.display}
            style={[styles.title, { color: colors.textPrimary }]}
          >
            Recupera tu acceso
          </Text>
          <Text
            maxFontSizeMultiplier={textScale.body}
            style={[styles.body, { color: colors.textSecondary }]}
          >
            Escribe el correo de tu cuenta de operador y te enviaremos un enlace.
          </Text>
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
          <AppButton
            testID="forgot-submit"
            label={phase === 'sending' ? 'Enviando…' : 'Enviar enlace'}
            onPress={handleSubmit}
            disabled={!canSubmit}
          />
        </>
      )}
    </ScreenScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: space[24], gap: space[20] },
  title: { fontFamily: fonts.bold, fontSize: 28 },
  body: { fontFamily: fonts.regular, fontSize: 17 },
  error: { fontFamily: fonts.medium, fontSize: 16 },
});
