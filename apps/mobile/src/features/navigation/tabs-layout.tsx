import { Tabs } from 'expo-router';
import type { SymbolViewProps } from 'expo-symbols';
import { type ColorValue, Platform, StyleSheet, Text } from 'react-native';

import { AppSymbol } from '@/components/app-symbol';
import { fonts, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

type TabIconProps = { color: ColorValue; size: number };

const tabIcon = (name: SymbolViewProps['name']) => {
  const TabIcon = ({ color, size }: TabIconProps) => (
    <AppSymbol name={name} size={size} tintColor={color} />
  );
  return TabIcon;
};

const TabHeaderTitle = ({ children }: { children: string }) => {
  const colors = useColors();
  return (
    <Text
      testID="tab-header-title"
      accessibilityRole="header"
      numberOfLines={1}
      maxFontSizeMultiplier={textScale.display}
      style={[styles.headerTitle, { color: colors.brand }]}
    >
      {children}
    </Text>
  );
};

type TabLabelProps = { color: ColorValue; children: string };

const TabLabel = ({ color, children }: TabLabelProps) => (
  <Text
    testID={`tab-label-${children}`}
    numberOfLines={1}
    maxFontSizeMultiplier={Platform.OS === 'ios' ? 1 : textScale.compact}
    style={[styles.tabLabel, { color }]}
  >
    {children}
  </Text>
);

const homeIcon = tabIcon({ ios: 'house', android: 'home' });
const historyIcon = tabIcon({ ios: 'list.bullet.rectangle', android: 'receipt_long' });
const summaryIcon = tabIcon({ ios: 'calendar', android: 'calendar_month' });
const supportIcon = tabIcon({ ios: 'questionmark.circle', android: 'help' });

export const TabsLayout = () => {
  const colors = useColors();
  return (
    <Tabs
      screenOptions={{
        headerTintColor: colors.brand,
        headerStyle: { backgroundColor: colors.canvas },
        headerTitle: TabHeaderTitle,
        sceneStyle: { backgroundColor: colors.canvas },
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabel: TabLabel,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{ title: 'Inicio', tabBarButtonTestID: 'tab-home', tabBarIcon: homeIcon }}
      />
      <Tabs.Screen
        name="history"
        options={{ title: 'Historial', tabBarButtonTestID: 'tab-history', tabBarIcon: historyIcon }}
      />
      <Tabs.Screen
        name="summary"
        options={{ title: 'Resumen', tabBarButtonTestID: 'tab-summary', tabBarIcon: summaryIcon }}
      />
      <Tabs.Screen
        name="support"
        options={{ title: 'Ayuda', tabBarButtonTestID: 'tab-support', tabBarIcon: supportIcon }}
      />
    </Tabs>
  );
};

const styles = StyleSheet.create({
  headerTitle: { fontFamily: fonts.semibold, fontSize: 17 },
  tabLabel: { fontFamily: fonts.medium, fontSize: 10 },
});
