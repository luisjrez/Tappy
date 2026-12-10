import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack, ThemeProvider } from 'expo-router';
import { QueryClient } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { appEnvironment } from '@/config/runtime';
import { DemoFrame } from '@/features/demo/demo-frame';
import { secureSessionStorage } from '@/session/secure-session-storage';
import { AppProviders } from '@/session/app-providers';
import { createSessionManager } from '@/session/session-manager';
import { followAppFocus } from '@/lib/react-query-native';
import { navigationTheme } from '@/theme/navigation-theme';
import { useColors } from '@/theme/use-colors';

SplashScreen.preventAutoHideAsync();

const environment = appEnvironment();

const demo = environment?.name === 'demo';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

const sessionManager =
  environment === null
    ? null
    : createSessionManager({
        apiUrl: environment.apiUrl,
        storage: secureSessionStorage(environment.name),
        now: () => new Date(),
      });

export default function RootLayout() {
  const colors = useColors();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });
  const ready = loaded || error !== null;

  useEffect(followAppFocus, []);

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);

  if (!ready) {
    return null;
  }
  const navigator = (
    <Stack
      screenOptions={{
        headerTintColor: colors.brand,
        headerStyle: { backgroundColor: colors.canvas },
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Stack.Screen
        name="index"
        options={{ headerShown: false, title: 'Bienvenida', statusBarStyle: 'light' }}
      />
      <Stack.Screen
        name="help/index"
        options={{ headerShown: false, title: 'Ayuda', statusBarStyle: 'light' }}
      />
      <Stack.Screen
        name="help/[topic]"
        options={{ headerShown: false, title: 'Ayuda', statusBarStyle: 'light' }}
      />
      <Stack.Screen name="storybook" options={{ headerShown: false }} />
      <Stack.Screen
        name="login"
        options={{ headerShown: false, title: 'Entrar', statusBarStyle: 'light' }}
      />
      <Stack.Screen
        name="forgot-password"
        options={{ headerShown: false, title: 'Recuperar acceso', statusBarStyle: 'light' }}
      />
      <Stack.Screen
        name="password-reset"
        options={{ headerShown: false, title: 'Contraseña nueva', statusBarStyle: 'light' }}
      />
      <Stack.Screen
        name="(tabs)"
        options={{ headerShown: false, title: 'Inicio', statusBarStyle: 'light' }}
      />
      <Stack.Screen
        name="profile"
        options={{ headerShown: false, title: 'Perfil', statusBarStyle: 'light' }}
      />
      <Stack.Screen
        name="charge/new"
        options={{ headerShown: false, title: 'Nuevo cobro', statusBarStyle: 'light' }}
      />
      <Stack.Screen
        name="charge/[saleId]"
        options={{ headerShown: false, statusBarStyle: 'light' }}
      />
    </Stack>
  );
  return (
    <AppProviders
      manager={sessionManager}
      apiUrl={environment?.apiUrl ?? null}
      storageScope={environment?.name ?? 'unconfigured'}
      queryClient={queryClient}
      demo={demo}
    >
      <StatusBar style="auto" />
      <ThemeProvider value={navigationTheme(scheme)}>
        {demo ? <DemoFrame>{navigator}</DemoFrame> : navigator}
      </ThemeProvider>
    </AppProviders>
  );
}
