import { focusManager } from '@tanstack/react-query';
import { AppState, type AppStateStatus, Platform } from 'react-native';

const onAppStateChange = (status: AppStateStatus) => {
  if (Platform.OS !== 'web') {
    focusManager.setFocused(status === 'active');
  }
};

export const followAppFocus = () => {
  const subscription = AppState.addEventListener('change', onAppStateChange);
  return () => subscription.remove();
};
