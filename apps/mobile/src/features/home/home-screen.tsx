import { Redirect } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BrandBand } from '@/components/brand-band';
import { ActiveChargeBanner, chargeRecoveryKey } from '@/features/charge/active-charge-banner';
import { PendingSaleBanner, pendingSaleKey } from '@/features/charge/pending-sale-banner';
import { MerchantPanel } from '@/features/merchant/merchant-panel';
import { merchantsKey } from '@/features/merchant/queries';
import { summaryKey } from '@/features/summary/queries';
import { RestoringScreen } from '@/features/session/session-status-screen';
import { useSession } from '@/session/session-context';
import { brandSurface, fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { HomeHero, HomeSections } from './home-sections';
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
      <BrandBand>
        <View style={styles.greeting}>
          <Text
            testID="home-identity"
            maxFontSizeMultiplier={textScale.body}
            style={styles.identity}
          >
            Entraste como operador: {state.identity.email}
          </Text>
          <ProfileButton email={state.identity.email} />
        </View>
        <HomeHero />
      </BrandBand>
      <View style={styles.content}>
        <PendingSaleBanner />
        <ActiveChargeBanner />
        <MerchantPanel nameShown={false} />
        <HomeSections />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: space[24], gap: space[16] },
  greeting: { flexDirection: 'row', alignItems: 'center', gap: space[16] },
  identity: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: brandSurface.text },
});
