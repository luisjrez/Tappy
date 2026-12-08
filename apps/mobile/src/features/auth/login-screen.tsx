import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/app-button';
import { TextField } from '@/components/text-field';
import { useSession } from '@/session/session-context';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import type { LoginFeedback } from './login-feedback';
import { signInOperator } from './sign-in';

const noFeedback: LoginFeedback = { general: null, fields: {} };

export const LoginScreen = ({ apiUrl }: { apiUrl: string }) => {
  const colors = useColors();
  const router = useRouter();
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<LoginFeedback>(noFeedback);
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

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.canvas }]} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <Text
          testID="login-title"
          accessibilityRole="header"
          maxFontSizeMultiplier={textScale.display}
          style={[styles.title, { color: colors.textPrimary }]}
        >
          Inicia sesión
        </Text>
        <Text
          maxFontSizeMultiplier={textScale.body}
          style={[styles.body, { color: colors.textSecondary }]}
        >
          Usa la cuenta de operador que te dio tu administrador.
        </Text>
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
          editable={!submitting}
          error={feedback.fields.email}
        />
        <TextField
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
        <AppButton
          testID="login-submit"
          label={submitting ? 'Entrando…' : 'Entrar'}
          onPress={handleSubmit}
          disabled={!canSubmit}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: space[24], gap: space[20] },
  title: { fontFamily: fonts.bold, fontSize: 28 },
  body: { fontFamily: fonts.regular, fontSize: 17 },
  error: { fontFamily: fonts.medium, fontSize: 16 },
});
