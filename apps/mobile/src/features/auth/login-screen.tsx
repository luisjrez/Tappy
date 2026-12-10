import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, type TextInputInstance, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { FormBand, FormBandNote } from '@/components/form-band';
import { ScreenScrollView } from '@/components/screen-scroll-view';
import { TextField } from '@/components/text-field';
import { useSession } from '@/session/session-context';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import type { LoginFeedback } from './login-feedback';
import { signInOperator } from './sign-in';

const noFeedback: LoginFeedback = { general: null, fields: {} };

export type LoginGuide = { email: string; password: string };

type LoginScreenProps = { apiUrl: string; guide?: LoginGuide };

export const LoginScreen = ({ apiUrl, guide }: LoginScreenProps) => {
  const colors = useColors();
  const router = useRouter();
  const { signIn } = useSession();
  const [email, setEmail] = useState(guide?.email ?? '');
  const [password, setPassword] = useState(guide?.password ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<LoginFeedback>(noFeedback);
  const passwordInput = useRef<TextInputInstance>(null);
  const canSubmit = email.trim() !== '' && password !== '' && !submitting;

  const submit = async () => {
    if (!canSubmit) {
      return;
    }
    setSubmitting(true);
    setFeedback(noFeedback);
    const result = await signInOperator(apiUrl, email.trim(), password);
    setPassword('');
    setSubmitting(false);
    if (!result.ok) {
      setFeedback(result.feedback);
      return;
    }
    await signIn({ session: result.session, identity: result.identity });
    router.replace('/home');
  };

  const handleSubmit = () => {
    void submit();
  };
  const focusPassword = () => passwordInput.current?.focus();
  const openRecovery = () => router.push('/forgot-password');
  const goBack = () => router.back();

  return (
    <ScreenScrollView
      style={[styles.screen, { backgroundColor: colors.canvas }]}
      contentContainerStyle={styles.content}
      insetBehavior="never"
      bottomGap={0}
    >
      <FormBand testID="login" title="Inicia sesión" onBack={goBack}>
        {guide ? null : (
          <FormBandNote>Usa la cuenta de operador que te dio tu administrador.</FormBandNote>
        )}
      </FormBand>
      <View style={styles.body}>
        {guide ? (
          <Text
            testID="login-demo-guide"
            maxFontSizeMultiplier={textScale.body}
            style={[styles.guide, { color: colors.warning }]}
          >
            {`Ya llenamos la cuenta de demostración (${guide.email}). No uses datos reales: esta app no se conecta a ningún banco.`}
          </Text>
        ) : null}
        <TextField
          testID="login-email"
          label="Correo"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="username"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={focusPassword}
          editable={!submitting}
          error={feedback.fields.email}
        />
        <TextField
          ref={passwordInput}
          testID="login-password"
          label="Contraseña"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={handleSubmit}
          editable={!submitting}
          error={feedback.fields.password}
        />
        {feedback.general ? (
          <Text
            testID="login-error"
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={textScale.body}
            style={[styles.error, { color: colors.error }]}
          >
            {feedback.general}
          </Text>
        ) : null}
        <View style={styles.spacer} />
        <View style={styles.actions}>
          <AppButton
            testID="login-submit"
            label={submitting ? 'Entrando…' : 'Entrar'}
            onPress={handleSubmit}
            disabled={!canSubmit}
          />
          {guide ? null : (
            <AppButton
              testID="login-forgot"
              label="Olvidé mi contraseña"
              variant="secondary"
              onPress={openRecovery}
              disabled={submitting}
            />
          )}
        </View>
      </View>
    </ScreenScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1 },
  body: {
    flex: 1,
    gap: 18,
    paddingTop: space[24],
    paddingHorizontal: space[20],
  },
  guide: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22 },
  spacer: { flex: 1 },
  actions: { gap: space[12] },
  error: { fontFamily: fonts.medium, fontSize: 16 },
});
