import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import { Redirect, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ScreenScrollView } from '@/components/screen-scroll-view';
import { ListGroup, ListRow } from '@/components/list-group';
import { useDemoMode } from '@/demo/demo-mode';
import { demoServer } from '@/demo/demo-server';
import { forgetDemoData } from '@/demo/demo-storage';
import { initialsOf } from '@/domain/initials';
import { lastDigits } from '@/domain/receiver-status';
import { useReceiver } from '@/features/merchant/queries';
import { useMerchantSelection } from '@/features/merchant/selected-merchant';
import { RestoringScreen } from '@/features/session/session-status-screen';
import { useSession } from '@/session/session-context';
import { fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

const roleLabels = new Map([
  ['operator', 'Operador'],
  ['admin', 'Administrador'],
]);

const ReceiverRow = ({ merchantId }: { merchantId: string }) => {
  const receiver = useReceiver(merchantId);
  const detail =
    receiver.data?.kind === 'configured'
      ? `${receiver.data.receiver.beneficiaryName} · ···· ${lastDigits(receiver.data.receiver.maskedAccount)}`
      : 'Tu administrador aún no prepara la cuenta que recibe.';
  return (
    <ListRow
      testID="profile-receiver"
      icon={{ ios: 'building.columns', android: 'account_balance' }}
      label="Cuenta que recibe"
      detail={receiver.isPending ? 'Cargando…' : detail}
    />
  );
};

export const ProfileScreen = () => {
  const colors = useColors();
  const router = useRouter();
  const { state, signOut } = useSession();
  const { selection } = useMerchantSelection();
  const demo = useDemoMode();
  const queryClient = useQueryClient();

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
    await signOut();
    demoServer.reset();
    await forgetDemoData(AsyncStorage);
    queryClient.clear();
    if (router.canDismiss()) {
      router.dismissAll();
    }
    router.replace('/');
  };
  const handleRestartDemo = () => {
    void restartDemo();
  };
  const openHelp = () => router.navigate('/support');

  return (
    <ScreenScrollView
      testID="profile-screen"
      style={{ backgroundColor: colors.canvas }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <View
          style={[styles.avatar, { backgroundColor: colors.brand }]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Text
            maxFontSizeMultiplier={textScale.body}
            style={[styles.initials, { color: colors.onBrand }]}
          >
            {initialsOf(title)}
          </Text>
        </View>
        <View style={styles.headerText}>
          <Text
            testID="profile-merchant"
            accessibilityRole="header"
            maxFontSizeMultiplier={textScale.display}
            style={[styles.title, { color: colors.textPrimary }]}
          >
            {title}
          </Text>
          <Text
            testID="profile-identity"
            maxFontSizeMultiplier={textScale.body}
            style={[styles.body, { color: colors.textSecondary }]}
          >
            {`${state.identity.email} · ${role}`}
          </Text>
        </View>
      </View>
      {merchant ? (
        <ListGroup title="Negocio">
          <ReceiverRow merchantId={merchant.id} />
        </ListGroup>
      ) : null}
      <ListGroup title="Preferencias">
        <ListRow
          testID="profile-text-size"
          icon={{ ios: 'textformat.size', android: 'format_size' }}
          label="Tamaño de texto"
          detail="Tappy usa el tamaño de letra de tu teléfono. Cámbialo en los ajustes de accesibilidad del teléfono."
        />
      </ListGroup>
      <ListGroup title="Soporte">
        <ListRow
          testID="profile-help"
          icon={{ ios: 'questionmark.circle', android: 'help' }}
          label="Ayuda"
          onPress={openHelp}
        />
        <ListRow
          testID="profile-terms-pending"
          icon={{ ios: 'doc.text', android: 'description' }}
          label="Términos y privacidad"
          detail="Los términos y el aviso de privacidad aún no están publicados."
        />
      </ListGroup>
      <ListGroup title="Sesión">
        <ListRow
          testID="profile-sign-out"
          icon={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout' }}
          label="Cerrar sesión"
          tone="danger"
          onPress={handleSignOut}
        />
      </ListGroup>
      {demo ? (
        <ListGroup title="Demostración">
          <ListRow
            testID="profile-demo-reset"
            icon={{ ios: 'arrow.counterclockwise', android: 'restart_alt' }}
            label="Reiniciar demostración"
            detail="Vuelve a los cobros de ejemplo y cierra la sesión."
            onPress={handleRestartDemo}
          />
        </ListGroup>
      ) : null}
    </ScreenScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: space[24], gap: space[24] },
  header: { flexDirection: 'row', alignItems: 'center', gap: space[16] },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { fontFamily: fonts.bold, fontSize: 22 },
  headerText: { flex: 1, gap: space[4] },
  title: { fontFamily: fonts.bold, fontSize: 24 },
  body: { fontFamily: fonts.regular, fontSize: 15 },
});
