import { Redirect } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { BrandBand } from '@/components/brand-band';
import { TappyLogo } from '@/components/tappy-logo';
import { ActiveChargeBanner, chargeRecoveryKey } from '@/features/charge/active-charge-banner';
import { PendingSaleBanner, pendingSaleKey } from '@/features/charge/pending-sale-banner';
import { MerchantPanel } from '@/features/merchant/merchant-panel';
import { merchantsKey } from '@/features/merchant/queries';
import { summaryKey } from '@/features/summary/queries';
import { RestoringScreen } from '@/features/session/session-status-screen';
import { useSession } from '@/session/session-context';
import { brandSurface, space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { HomeHero, HomePending, HomeRecent } from './home-sections';
import { ProfileButton } from './profile-button';
import { pendingSalesKey, recentSalesKey } from './queries';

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
      queryClient.invalidateQueries({ queryKey: pendingSalesKey }),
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
      contentInsetAdjustmentBehavior="never"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={colors.brand}
          colors={[colors.brand]}
        />
      }
    >
      <BrandBand testID="home-band" underStatusBar gap={space[20]} bottom={28} deco={homeDeco}>
        <View style={styles.topRow}>
          <TappyLogo testID="home-logo" color={brandSurface.text} />
          <ProfileButton email={state.identity.email} />
        </View>
        <HomeHero />
      </BrandBand>
      <View style={styles.content}>
        <PendingSaleBanner />
        <ActiveChargeBanner />
        <HomePending />
        <MerchantPanel />
        <HomeRecent />
      </View>
    </ScrollView>
  );
};

const homeDeco = { top: 128, opacity: 0.12 };

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: space[20],
    paddingTop: space[20],
    paddingBottom: space[8],
    gap: space[16],
  },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
