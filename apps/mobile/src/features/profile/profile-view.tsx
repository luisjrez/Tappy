import { StyleSheet, Text, View } from 'react-native';

import { ListGroup, ListRow } from '@/components/list-group';
import { initialsOf } from '@/domain/initials';
import { lastDigits, type ReceiverLookup } from '@/domain/receiver-status';
import type { Remote } from '@/lib/remote';
import { fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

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
    icon={{ ios: 'building.columns', android: 'account_balance' }}
    label="Cuenta que recibe"
    detail={receiverDetail(state)}
  />
);

type ProfileViewProps = {
  title: string;
  identityLine: string;
  receiver: Remote<ReceiverLookup> | null;
  demo: boolean;
  onHelp: () => void;
  onSignOut: () => void;
  onRestartDemo: () => void;
};

export const ProfileView = ({
  title,
  identityLine,
  receiver,
  demo,
  onHelp,
  onSignOut,
  onRestartDemo,
}: ProfileViewProps) => {
  const colors = useColors();
  return (
    <View style={styles.content}>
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
            {identityLine}
          </Text>
        </View>
      </View>
      {receiver === null ? null : (
        <ListGroup title="Negocio">
          <ReceiverRow state={receiver} />
        </ListGroup>
      )}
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
          onPress={onHelp}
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
          onPress={onSignOut}
        />
      </ListGroup>
      {demo ? (
        <ListGroup title="Demostración">
          <ListRow
            testID="profile-demo-reset"
            icon={{ ios: 'arrow.counterclockwise', android: 'restart_alt' }}
            label="Reiniciar demostración"
            detail="Vuelve a los cobros de ejemplo y cierra la sesión."
            onPress={onRestartDemo}
          />
        </ListGroup>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  content: { gap: space[24] },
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
