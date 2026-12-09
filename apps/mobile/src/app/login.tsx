import { Text } from 'react-native';

import { appEnvironment } from '@/config/runtime';
import { DEMO_EMAIL, DEMO_PASSWORD } from '@/demo/demo-server';
import { LoginScreen } from '@/features/auth/login-screen';

const demoGuide = { email: DEMO_EMAIL, password: DEMO_PASSWORD };

export default function Login() {
  const environment = appEnvironment();
  return environment === null ? (
    <Text testID="login-config-error">Configuración no válida</Text>
  ) : (
    <LoginScreen
      apiUrl={environment.apiUrl}
      guide={environment.name === 'demo' ? demoGuide : undefined}
    />
  );
}
