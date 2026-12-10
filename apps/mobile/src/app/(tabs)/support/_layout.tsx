import { Stack } from 'expo-router';

const screenOptions = { headerShown: false, statusBarStyle: 'light' } as const;

export default function SupportLayout() {
  return <Stack screenOptions={screenOptions} />;
}
