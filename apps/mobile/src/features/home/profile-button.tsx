import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { initialsOf } from '@/domain/initials';
import { useMerchantSelection } from '@/features/merchant/selected-merchant';
import { fonts, radius, textScale, touchTarget } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

export const ProfileButton = ({ email }: { email: string }) => {
  const colors = useColors();
  const router = useRouter();
  const { selection } = useMerchantSelection();
  const name = selection?.kind === 'selected' ? selection.merchant.name : email;
  const openProfile = () => router.push('/profile');
  return (
    <Pressable
      testID="home-profile"
      accessibilityRole="button"
      accessibilityLabel="Perfil y cerrar sesión"
      onPress={openProfile}
      style={[styles.avatar, { backgroundColor: colors.brand }]}
    >
      <Text
        testID="home-profile-initials"
        maxFontSizeMultiplier={textScale.display}
        style={[styles.initials, { color: colors.onBrand }]}
      >
        {initialsOf(name)}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  avatar: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { fontFamily: fonts.bold, fontSize: 17 },
});
