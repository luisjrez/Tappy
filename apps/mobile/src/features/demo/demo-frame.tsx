import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { DemoBanner } from './demo-banner';

export const DemoFrame = ({ children }: { children: ReactNode }) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.frame}>
      <SafeAreaInsetsContext.Provider value={{ ...insets, bottom: 0 }}>
        <View style={styles.frame}>{children}</View>
      </SafeAreaInsetsContext.Provider>
      <DemoBanner />
    </View>
  );
};

const styles = StyleSheet.create({
  frame: { flex: 1 },
});
