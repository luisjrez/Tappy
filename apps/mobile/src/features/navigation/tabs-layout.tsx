import { Tabs } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';

import { fonts } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

type TabIconProps = { color: ColorValue; size: number };

const tabIcon = (name: SymbolViewProps['name']) => {
  const TabIcon = ({ color, size }: TabIconProps) => (
    <SymbolView name={name} size={size} tintColor={color} />
  );
  return TabIcon;
};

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
        headerTitleStyle: { fontFamily: fonts.semibold, color: colors.brand },
        sceneStyle: { backgroundColor: colors.canvas },
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontFamily: fonts.medium },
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
