import { Text } from 'react-native';

import { appEnvironment } from '@/config/runtime';
import { ForgotPasswordScreen } from '@/features/auth/forgot-password-screen';

export default function ForgotPassword() {
  const environment = appEnvironment();
  return environment === null ? (
    <Text testID="forgot-config-error">Configuración no válida</Text>
  ) : (
    <ForgotPasswordScreen apiUrl={environment.apiUrl} />
  );
}
