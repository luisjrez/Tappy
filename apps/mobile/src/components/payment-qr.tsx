import { StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { qrColors, radius, space } from '@/theme/tokens';

type PaymentQrProps = {
  testID: string;
  payload: string;
  accessibilityLabel: string;
};

export const PaymentQr = ({ testID, payload, accessibilityLabel }: PaymentQrProps) => (
  <View
    testID={testID}
    accessible
    accessibilityRole="image"
    accessibilityLabel={accessibilityLabel}
    style={styles.frame}
  >
    <QRCode
      value={payload}
      size={240}
      quietZone={8}
      ecl="M"
      color={qrColors.foreground}
      backgroundColor={qrColors.background}
    />
  </View>
);

const styles = StyleSheet.create({
  frame: {
    alignSelf: 'center',
    backgroundColor: qrColors.background,
    borderRadius: radius.md,
    padding: space[12],
  },
});
