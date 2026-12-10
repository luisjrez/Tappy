import { StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

type RecoveryNoticeProps = {
  testID: string;
  title: string;
  body: string;
  actionTestID: string;
  actionLabel: string;
  onAction: () => void;
};

const RecoveryNotice = ({
  testID,
  title,
  body,
  actionTestID,
  actionLabel,
  onAction,
}: RecoveryNoticeProps) => {
  const colors = useColors();
  return (
    <View style={styles.notice}>
      <View testID={testID} accessible accessibilityLiveRegion="polite" style={styles.copy}>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={textScale.display}
          style={[styles.title, { color: colors.textPrimary }]}
        >
          {title}
        </Text>
        <Text
          maxFontSizeMultiplier={textScale.body}
          style={[styles.body, { color: colors.textSecondary }]}
        >
          {body}
        </Text>
      </View>
      <AppButton testID={actionTestID} label={actionLabel} onPress={onAction} />
    </View>
  );
};

type NoticeAction = { onAction: () => void };

export const LinkRequestedNotice = ({ onAction }: NoticeAction) => (
  <RecoveryNotice
    testID="forgot-sent"
    title="Revisa tu correo"
    body="Si el correo tiene una cuenta de operador, te enviamos un enlace para crear una contraseña nueva. El enlace vence pronto y solo sirve una vez."
    actionTestID="forgot-login"
    actionLabel="Volver a entrar"
    onAction={onAction}
  />
);

export const InvalidLinkNotice = ({ onAction }: NoticeAction) => (
  <RecoveryNotice
    testID="reset-invalid"
    title="Este enlace no es válido"
    body="Puede estar vencido o ya se usó. Pide un enlace nuevo; tu contraseña no cambió."
    actionTestID="reset-request-new"
    actionLabel="Pedir otro enlace"
    onAction={onAction}
  />
);

export const PasswordChangedNotice = ({ onAction }: NoticeAction) => (
  <RecoveryNotice
    testID="reset-done"
    title="Contraseña actualizada"
    body="Cerramos las sesiones abiertas en todos tus teléfonos. Entra con tu contraseña nueva."
    actionTestID="reset-login"
    actionLabel="Entrar"
    onAction={onAction}
  />
);

const styles = StyleSheet.create({
  notice: { flex: 1, gap: space[24] },
  copy: { flex: 1, gap: space[8] },
  title: { fontFamily: fonts.bold, fontSize: 20 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22 },
});
