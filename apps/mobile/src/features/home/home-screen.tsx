import { Redirect } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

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
import { ProfileButton } from './profile-button';
import { recentSalesKey } from './queries';

export const HomeScreen = () => {
  const colors = useColors();
  const { state } = useSession();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  if (state.status === 'restoring') {
    return <RestoringScreen />;
  }
  if (state.status !== 'signed_in') {
    return <Redirect href="/" />;
  }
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
      <View style={styles.greeting}>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={textScale.display}
          style={[styles.title, { color: colors.textPrimary }]}
        >
          Hola
        </Text>
        <ProfileButton email={state.identity.email} />
      </View>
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
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: space[24], gap: space[16] },
  greeting: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: fonts.bold, fontSize: 28 },
  body: { fontFamily: fonts.regular, fontSize: 17 },
});
