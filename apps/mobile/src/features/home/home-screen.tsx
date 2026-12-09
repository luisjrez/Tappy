import { Redirect, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text } from 'react-native';

import { AppButton } from '@/components/app-button';
import { ActiveChargeBanner, chargeRecoveryKey } from '@/features/charge/active-charge-banner';
import { PendingSaleBanner, pendingSaleKey } from '@/features/charge/pending-sale-banner';
import { MerchantPanel } from '@/features/merchant/merchant-panel';
import { merchantsKey } from '@/features/merchant/queries';
import { summaryKey } from '@/features/summary/queries';
import { RestoringScreen } from '@/features/session/session-status-screen';
import { useSession } from '@/session/session-context';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { HomeSections } from './home-sections';
import { recentSalesKey } from './queries';

export const HomeScreen = () => {
  const colors = useColors();
  const router = useRouter();
  const { state, signOut } = useSession();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  if (state.status === 'restoring') {
    return <RestoringScreen />;
  }
  if (state.status !== 'signed_in') {
    return <Redirect href="/" />;
  }
  const leave = async () => {
    await signOut();
    if (router.canDismiss()) {
      router.dismissAll();
    }
    router.replace('/');
  };
  const handleSignOut = () => {
    void leave();
  };
  const reload = async () => {
    setRefreshing(true);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: merchantsKey }),
      queryClient.invalidateQueries({ queryKey: pendingSaleKey }),
      queryClient.invalidateQueries({ queryKey: chargeRecoveryKey }),
      queryClient.invalidateQueries({ queryKey: summaryKey }),
      queryClient.invalidateQueries({ queryKey: recentSalesKey }),
    ]);
    setRefreshing(false);
  };
  const handleRefresh = () => {
    void reload();
  };
  return (
    <ScrollView
      testID="home-screen"
      style={{ backgroundColor: colors.canvas }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={colors.brand}
          colors={[colors.brand]}
        />
      }
    >
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={textScale.display}
        style={[styles.title, { color: colors.textPrimary }]}
      >
        Hola
      </Text>
      <Text
        testID="home-identity"
        maxFontSizeMultiplier={textScale.body}
        style={[styles.body, { color: colors.textSecondary }]}
      >
        Entraste como operador: {state.identity.email}
      </Text>
      <PendingSaleBanner />
      <ActiveChargeBanner />
      <MerchantPanel />
      <HomeSections />
      <AppButton
        testID="home-sign-out"
        label="Cerrar sesión"
        variant="secondary"
        onPress={handleSignOut}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: space[24], gap: space[16] },
  title: { fontFamily: fonts.bold, fontSize: 28 },
  body: { fontFamily: fonts.regular, fontSize: 17 },
});
