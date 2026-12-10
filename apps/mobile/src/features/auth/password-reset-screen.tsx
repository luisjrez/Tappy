import { useRouter } from 'expo-router';
import { type ReactNode, useRef, useState } from 'react';
import { StyleSheet, Text, type TextInputInstance } from 'react-native';

import { type ResetConfirmFailure, confirmPasswordReset } from '@/api/password-reset';
import { AppButton } from '@/components/app-button';
import { ScreenScrollView } from '@/components/screen-scroll-view';
import { TextField } from '@/components/text-field';
import { useSession } from '@/session/session-context';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { InvalidLinkNotice, PasswordChangedNotice } from './recovery-notice';

type ResetPhase = 'editing' | 'saving' | 'done' | 'invalid_link';

const failureMessages: Record<Exclude<ResetConfirmFailure, 'invalid_link'>, string> = {
  policy: 'Usa al menos 12 caracteres y evita contraseñas comunes.',
  network: 'Sin conexión: tu contraseña no cambió. Intenta de nuevo.',
  unavailable: 'Algo salió mal y tu contraseña no cambió. Intenta de nuevo en unos minutos.',
};

const MISMATCH = 'Las contraseñas no coinciden.';

const ResetFrame = ({ children }: { children: ReactNode }) => {
  const colors = useColors();
  return (
    <ScreenScrollView
      style={[styles.screen, { backgroundColor: colors.canvas }]}
      contentContainerStyle={styles.content}
    >
      {children}
    </ScreenScrollView>
  );
};

type PasswordResetScreenProps = { apiUrl: string; token: string | null };

export const PasswordResetScreen = ({ apiUrl, token }: PasswordResetScreenProps) => {
  const colors = useColors();
  const router = useRouter();
  const { signOut } = useSession();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [phase, setPhase] = useState<ResetPhase>(token === null ? 'invalid_link' : 'editing');
  const [error, setError] = useState<string | null>(null);
  const confirmationInput = useRef<TextInputInstance>(null);
  const canSubmit = password !== '' && confirmation !== '' && phase === 'editing';

  const markDone = () => setPhase('done');

  const submit = async () => {
    if (!canSubmit || token === null) {
      return;
    }
    if (password !== confirmation) {
      setError(MISMATCH);
      return;
    }
    setPhase('saving');
    setError(null);
    const result = await confirmPasswordReset(apiUrl, token, password);
    if (result.ok) {
      setPassword('');
      setConfirmation('');
      await signOut().then(markDone, markDone);
      return;
    }
    if (result.kind === 'invalid_link') {
      setPhase('invalid_link');
      return;
    }
    setError(failureMessages[result.kind]);
    setPhase('editing');
  };

  const handleSubmit = () => {
    void submit();
  };
  const focusConfirmation = () => confirmationInput.current?.focus();
  const requestNewLink = () => router.replace('/forgot-password');
  const goToLogin = () => router.replace('/login');

  if (phase === 'invalid_link') {
    return (
      <ResetFrame>
        <InvalidLinkNotice onAction={requestNewLink} />
      </ResetFrame>
    );
  }

  if (phase === 'done') {
    return (
      <ResetFrame>
        <PasswordChangedNotice onAction={goToLogin} />
      </ResetFrame>
    );
  }

  return (
    <ResetFrame>
      <Text
        testID="reset-title"
        accessibilityRole="header"
        maxFontSizeMultiplier={textScale.display}
        style={[styles.title, { color: colors.textPrimary }]}
      >
        Crea una contraseña nueva
      </Text>
      <Text
        testID="reset-policy"
        maxFontSizeMultiplier={textScale.body}
        style={[styles.body, { color: colors.textSecondary }]}
      >
        Mínimo 12 caracteres. Evita contraseñas comunes; una frase larga es más segura.
      </Text>
      <TextField
        testID="reset-password"
        label="Contraseña nueva"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={focusConfirmation}
        editable={phase === 'editing'}
      />
      <TextField
        ref={confirmationInput}
        testID="reset-confirmation"
        label="Repite la contraseña"
        value={confirmation}
        onChangeText={setConfirmation}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={handleSubmit}
        editable={phase === 'editing'}
      />
      {error ? (
        <Text
          testID="reset-error"
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          maxFontSizeMultiplier={textScale.body}
          style={[styles.error, { color: colors.error }]}
        >
          {error}
        </Text>
      ) : null}
      <AppButton
        testID="reset-submit"
        label={phase === 'saving' ? 'Guardando…' : 'Guardar contraseña'}
        onPress={handleSubmit}
        disabled={!canSubmit}
      />
    </ResetFrame>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: space[24], gap: space[20] },
  title: { fontFamily: fonts.bold, fontSize: 28 },
  body: { fontFamily: fonts.regular, fontSize: 17 },
  error: { fontFamily: fonts.medium, fontSize: 16 },
});
