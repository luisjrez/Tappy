import { useRouter } from 'expo-router';
import { type ReactNode, useRef, useState } from 'react';
import { StyleSheet, Text, type TextInputInstance, View } from 'react-native';

import { type ResetConfirmFailure, confirmPasswordReset } from '@/api/password-reset';
import { AppButton } from '@/components/app-button';
import { FormBand, FormBandNote } from '@/components/form-band';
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

type ResetFrameProps = { note?: string; onBack: () => void; children: ReactNode };

const ResetFrame = ({ note, onBack, children }: ResetFrameProps) => {
  const colors = useColors();
  return (
    <ScreenScrollView
      style={[styles.screen, { backgroundColor: colors.canvas }]}
      contentContainerStyle={styles.content}
      insetBehavior="never"
      bottomGap={0}
    >
      <FormBand testID="reset" title="Contraseña nueva" onBack={onBack}>
        {note === undefined ? null : <FormBandNote testID="reset-policy">{note}</FormBandNote>}
      </FormBand>
      <View style={styles.body}>{children}</View>
    </ScreenScrollView>
  );
};

const POLICY = 'Mínimo 12 caracteres. Evita contraseñas comunes; una frase larga es más segura.';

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
      <ResetFrame onBack={goToLogin}>
        <InvalidLinkNotice onAction={requestNewLink} />
      </ResetFrame>
    );
  }

  if (phase === 'done') {
    return (
      <ResetFrame onBack={goToLogin}>
        <PasswordChangedNotice onAction={goToLogin} />
      </ResetFrame>
    );
  }

  return (
    <ResetFrame note={POLICY} onBack={goToLogin}>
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
      <View style={styles.spacer} />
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
  content: { flexGrow: 1 },
  body: { flex: 1, gap: 18, paddingTop: space[24], paddingHorizontal: space[20] },
  spacer: { flex: 1 },
  error: { fontFamily: fonts.medium, fontSize: 16 },
});
