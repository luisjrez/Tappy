import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon, type IconName } from '@/components/app-icon';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];
type BottomTabViewRoute = BottomTabBarProps['state']['routes'][number];

type TabSpec = { title: string; icon: IconName; testID: string };

const tabSpecs: Record<string, TabSpec> = {
  home: { title: 'Inicio', icon: 'house', testID: 'tab-home' },
  history: { title: 'Historial', icon: 'history', testID: 'tab-history' },
  summary: { title: 'Resumen', icon: 'chart-column', testID: 'tab-summary' },
  support: { title: 'Ayuda', icon: 'circle-question-mark', testID: 'tab-support' },
};

const homeIndicatorOverlap = 4;

type TabButtonProps = {
  spec: TabSpec;
  position: string;
  focused: boolean;
  onSelect: () => void;
};

const TabButton = ({ spec, position, focused, onSelect }: TabButtonProps) => {
  const colors = useColors();
  const tint = focused ? colors.brand : colors.textSecondary;
  return (
    <Pressable
      testID={spec.testID}
      accessibilityRole="tab"
      accessibilityLabel={`${spec.title}, ${position}`}
      accessibilityState={{ selected: focused }}
      onPress={onSelect}
      style={styles.tab}
    >
      <AppIcon name={spec.icon} size={24} color={tint} />
      <Text
        testID={`tab-label-${spec.title}`}
        numberOfLines={1}
        maxFontSizeMultiplier={Platform.OS === 'ios' ? 1 : textScale.compact}
        style={[styles.label, { color: tint, fontFamily: focused ? fonts.bold : fonts.medium }]}
      >
        {spec.title}
      </Text>
    </Pressable>
  );
};

type TabSlotProps = Pick<BottomTabBarProps, 'emitter' | 'navigateToTab'> & {
  route: BottomTabViewRoute;
  index: number;
  count: number;
  focused: boolean;
};

const TabSlot = ({ route, index, count, focused, emitter, navigateToTab }: TabSlotProps) => {
  const spec = tabSpecs[route.name];
  if (spec === undefined) {
    return null;
  }
  const select = () => {
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (!focused && !event.defaultPrevented) {
      navigateToTab(route.key);
    }
  };
  return (
    <TabButton
      spec={spec}
      position={`pestaña ${index + 1} de ${count}`}
      focused={focused}
      onSelect={select}
    />
  );
};

const PenTabBar = ({ state, emitter, navigateToTab, insets }: BottomTabBarProps) => {
  const colors = useColors();
  return (
    <View
      testID="tab-bar"
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom - homeIndicatorOverlap, space[8]),
        },
      ]}
    >
      {state.routes.map((route, index) => (
        <TabSlot
          key={route.key}
          route={route}
          index={index}
          count={state.routes.length}
          focused={index === state.index}
          emitter={emitter}
          navigateToTab={navigateToTab}
        />
      ))}
    </View>
  );
};

const renderTabBar = (props: BottomTabBarProps) => <PenTabBar {...props} />;

export const TabsLayout = () => {
  const colors = useColors();
  return (
    <Tabs
      tabBar={renderTabBar}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.canvas } }}
    >
      <Tabs.Screen name="home" options={{ title: tabSpecs.home.title }} />
      <Tabs.Screen name="history" options={{ title: tabSpecs.history.title }} />
      <Tabs.Screen name="summary" options={{ title: tabSpecs.summary.title }} />
      <Tabs.Screen name="support" options={{ title: tabSpecs.support.title }} />
    </Tabs>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: space[8],
    paddingHorizontal: space[12],
  },
  tab: { flex: 1, alignItems: 'center', gap: space[4], paddingVertical: 6 },
  label: { fontSize: 13 },
});
