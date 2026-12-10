import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ScreenScrollView } from '@/components/screen-scroll-view';
import { useDemoMode } from '@/demo/demo-mode';
import { demoServer } from '@/demo/demo-server';
import { forgetDemoData } from '@/demo/demo-storage';
import { useReceiver } from '@/features/merchant/queries';
import { useMerchantSelection } from '@/features/merchant/selected-merchant';
import { RestoringScreen } from '@/features/session/session-status-screen';
import { remoteOf } from '@/lib/remote';
import { useSession } from '@/session/session-context';
import { space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { ProfileBand, ProfileView } from './profile-view';

const roleLabels = new Map([
  ['operator', 'Operador'],
  ['admin', 'Administrador'],
]);

export const ProfileScreen = () => {
  const colors = useColors();
  const router = useRouter();
  const { state, signOut } = useSession();
  const { merchants, selection, startChanging } = useMerchantSelection();
  const demo = useDemoMode();
  const merchantId = selection?.kind === 'selected' ? selection.merchant.id : '';
  const receiver = useReceiver(merchantId);

  if (state.status === 'restoring') {
    return <RestoringScreen />;
  }
  if (state.status !== 'signed_in') {
    return <Redirect href="/" />;
  }
  const merchant = selection?.kind === 'selected' ? selection.merchant : null;
  const title = merchant?.name ?? state.identity.email;
  const role = roleLabels.get(state.identity.role) ?? state.identity.role;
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
  const restartDemo = async () => {
    await forgetDemoData(AsyncStorage);
    demoServer.reset();
    await leave();
  };
  const handleRestartDemo = () => {
    void restartDemo();
  };
  const openHelp = () => router.navigate('/support');
  const goBack = () => router.back();
  const changeMerchant = () => {
    startChanging();
    router.navigate('/home');
  };
  const severalMerchants = (merchants.data?.length ?? 0) > 1;

  return (
    <ScreenScrollView
      testID="profile-screen"
      style={{ backgroundColor: colors.canvas }}
      insetBehavior="never"
    >
      <ProfileBand
        title={title}
        identityLine={`${state.identity.email} · ${role}`}
        onBack={goBack}
      />
      <View style={styles.content}>
        <ProfileView
          receiver={merchant ? remoteOf(receiver) : null}
          onChangeMerchant={merchant !== null && severalMerchants ? changeMerchant : null}
          demo={demo}
          onHelp={openHelp}
          onSignOut={handleSignOut}
          onRestartDemo={handleRestartDemo}
        />
      </View>
    </ScreenScrollView>
  );
};

const styles = StyleSheet.create({
  content: { paddingTop: space[20], paddingHorizontal: space[20], paddingBottom: space[24] },
});
