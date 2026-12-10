import { useLinkingURL } from 'expo-linking';
import { Text } from 'react-native';

import { appEnvironment } from '@/config/runtime';
import { tokenFromResetLink } from '@/domain/reset-link';
import { PasswordResetScreen } from '@/features/auth/password-reset-screen';

export default function PasswordReset() {
  const environment = appEnvironment();
  const token = tokenFromResetLink(useLinkingURL());
  return environment === null ? (
    <Text testID="reset-config-error">Configuración no válida</Text>
  ) : (
    <PasswordResetScreen key={token} apiUrl={environment.apiUrl} token={token} />
  );
}
