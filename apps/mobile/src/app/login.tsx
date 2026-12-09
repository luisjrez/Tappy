import { Text } from 'react-native';

import { appEnvironment } from '@/config/runtime';
import { LoginScreen } from '@/features/auth/login-screen';

export default function Login() {
  const environment = appEnvironment();
  return environment === null ? (
    <Text testID="login-config-error">Configuración no válida</Text>
  ) : (
    <LoginScreen apiUrl={environment.apiUrl} />
  );
}
