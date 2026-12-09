import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import { QueryClient } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { appEnvironment } from '@/config/runtime';
import { DemoBanner } from '@/features/demo/demo-banner';
import { secureSessionStorage } from '@/session/secure-session-storage';
import { AppProviders } from '@/session/app-providers';
import { createSessionManager } from '@/session/session-manager';
import { followAppFocus } from '@/lib/react-query-native';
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
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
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
  return (
    <AppProviders
      manager={sessionManager}
      apiUrl={environment?.apiUrl ?? null}
      storageScope={environment?.name ?? 'unconfigured'}
      queryClient={queryClient}
      demo={demo}
    >
      <StatusBar style="auto" />
      {demo ? <DemoBanner /> : null}
      <View style={styles.navigation}>
        <SafeAreaProvider>
          <Stack
            screenOptions={{
              headerTintColor: colors.brand,
              headerStyle: { backgroundColor: colors.canvas },
              contentStyle: { backgroundColor: colors.canvas },
            }}
          >
            <Stack.Screen name="index" options={{ headerShown: false, title: 'Bienvenida' }} />
            <Stack.Screen name="help" options={{ title: 'Ayuda' }} />
            <Stack.Screen name="storybook" options={{ headerShown: false }} />
            <Stack.Screen name="login" options={{ title: 'Entrar' }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Inicio' }} />
            <Stack.Screen name="profile" options={{ title: 'Perfil' }} />
            <Stack.Screen name="charge/new" options={{ title: 'Nuevo cobro' }} />
            <Stack.Screen name="charge/[saleId]" options={{ title: 'Cobro' }} />
          </Stack>
        </SafeAreaProvider>
      </View>
    </AppProviders>
  );
}

const styles = StyleSheet.create({
  navigation: { flex: 1 },
});
