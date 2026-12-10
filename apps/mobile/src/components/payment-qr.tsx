import { StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { qrColors, space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

type PaymentQrProps = {
  testID: string;
  payload: string;
  accessibilityLabel: string;
};

export const PaymentQr = ({ testID, payload, accessibilityLabel }: PaymentQrProps) => {
  const colors = useColors();
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={[styles.frame, { borderColor: colors.border }]}
    >
      <QRCode
        value={payload}
        size={204}
        quietZone={0}
        ecl="M"
        color={qrColors.foreground}
        backgroundColor={qrColors.background}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  frame: {
    alignSelf: 'center',
    backgroundColor: qrColors.background,
    borderRadius: 20,
    borderWidth: 1,
    padding: space[16],
  },
});
