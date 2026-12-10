import { StyleSheet, Text, View } from 'react-native';

import { BrandBand } from '@/components/brand-band';
import { BandBack } from '@/components/form-band';
import { ListGroup, ListRow } from '@/components/list-group';
import { initialsOf } from '@/domain/initials';
import { lastDigits, type ReceiverLookup } from '@/domain/receiver-status';
import type { Remote } from '@/lib/remote';
import { brandSurface, fonts, radius, space, textScale } from '@/theme/tokens';
import { useLargeText } from '@/theme/use-large-text';

const receiverDetail = (state: Remote<ReceiverLookup>): string => {
  if (state.kind === 'loading') {
    return 'Cargando…';
  }
  if (state.kind === 'error') {
    return 'No pudimos cargar la cuenta que recibe. Revisa tu internet.';
  }
  return state.data.kind === 'configured'
    ? `${state.data.receiver.beneficiaryName} · ···· ${lastDigits(state.data.receiver.maskedAccount)}`
    : 'Tu administrador aún no prepara la cuenta que recibe.';
};

const ReceiverRow = ({ state }: { state: Remote<ReceiverLookup> }) => (
  <ListRow
    testID="profile-receiver"
    icon={'landmark'}
    label="Cuenta que recibe"
    detail={receiverDetail(state)}
  />
);

type ProfileViewProps = {
  receiver: Remote<ReceiverLookup> | null;
  onChangeMerchant: (() => void) | null;
  demo: boolean;
  onHelp: () => void;
  onSignOut: () => void;
  onRestartDemo: () => void;
};

type ProfileBandProps = { title: string; email: string; role: string; onBack: () => void };

export const ProfileBand = ({ title, email, role, onBack }: ProfileBandProps) => {
  const largeText = useLargeText();
  return (
    <BrandBand
      testID="profile-band"
      underStatusBar
      statusGap={space[4]}
      gap={space[4]}
      bottom={22}
      deco={profileDeco}
    >
      <View style={styles.nav}>
        <BandBack testID="profile-back" label="Inicio" onPress={onBack} />
      </View>
      <View testID="profile-header" style={largeText ? styles.headerStacked : styles.header}>
        <View
          style={styles.avatar}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Text maxFontSizeMultiplier={1} style={styles.initials}>
            {initialsOf(title)}
          </Text>
        </View>
        <View style={styles.headerText}>
          <Text
            testID="profile-merchant"
            accessibilityRole="header"
            maxFontSizeMultiplier={textScale.display}
            style={styles.title}
          >
            {title}
          </Text>
          <Text testID="profile-email" maxFontSizeMultiplier={textScale.body} style={styles.body}>
            {email}
          </Text>
          <Text testID="profile-role" maxFontSizeMultiplier={textScale.body} style={styles.body}>
            {role}
          </Text>
        </View>
      </View>
    </BrandBand>
  );
};

export const ProfileView = ({
  receiver,
  onChangeMerchant,
  demo,
  onHelp,
  onSignOut,
  onRestartDemo,
}: ProfileViewProps) => (
  <View style={styles.content}>
    {receiver === null ? null : (
      <ListGroup title="Negocio">
        <ReceiverRow state={receiver} />
        {onChangeMerchant === null ? null : (
          <ListRow
            testID="profile-change-merchant"
            icon="store"
            label="Cambiar comercio"
            onPress={onChangeMerchant}
          />
        )}
      </ListGroup>
    )}
    <ListGroup title="Preferencias">
      <ListRow
        testID="profile-text-size"
        icon={'a-large-small'}
        label="Tamaño de texto"
        detail="Tappy usa el tamaño de letra de tu teléfono. Cámbialo en los ajustes de accesibilidad del teléfono."
      />
    </ListGroup>
    <ListGroup title="Soporte">
      <ListRow testID="profile-help" icon={'circle-question-mark'} label="Ayuda" onPress={onHelp} />
      <ListRow
        testID="profile-terms-pending"
        icon={'file-text'}
        label="Términos y privacidad"
        detail="Los términos y el aviso de privacidad aún no están publicados."
      />
    </ListGroup>
    <ListGroup>
      <ListRow
        testID="profile-sign-out"
        icon={'log-out'}
        label="Cerrar sesión"
        tone="danger"
        onPress={onSignOut}
      />
    </ListGroup>
    {demo ? (
      <ListGroup title="Demostración">
        <ListRow
          testID="profile-demo-reset"
          icon={'rotate-ccw'}
          label="Reiniciar demostración"
          detail="Vuelve a los cobros de ejemplo y cierra la sesión."
          onPress={onRestartDemo}
        />
      </ListGroup>
    ) : null}
  </View>
);

const profileDeco = { top: 60, opacity: 0.1 };

const styles = StyleSheet.create({
  content: { gap: 22 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space[16], paddingTop: space[4] },
  headerStacked: { gap: space[12], paddingTop: space[4] },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: brandSurface.accent,
  },
  initials: { fontFamily: fonts.bold, fontSize: 26, color: brandSurface.background },
  nav: { marginHorizontal: -space[8] },
  headerText: { flexShrink: 1, flexGrow: 1, gap: space[4] },
  title: { fontFamily: fonts.bold, fontSize: 24, color: brandSurface.text },
  body: { fontFamily: fonts.regular, fontSize: 16, color: brandSurface.muted },
});
