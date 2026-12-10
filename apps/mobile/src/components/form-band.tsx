import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { brandSurface, fonts, space, textScale } from '@/theme/tokens';

import { AppIcon } from './app-icon';
import { BrandBand } from './brand-band';

type FormBandProps = {
  testID: string;
  title: string;
  onBack: () => void;
  children?: ReactNode;
};

const formDeco = { top: 80, opacity: 0.1 };

export const FormBand = ({ testID, title, onBack, children }: FormBandProps) => (
  <BrandBand testID={`${testID}-band`} underStatusBar statusGap={0} deco={formDeco}>
    <View style={styles.nav}>
      <Pressable
        testID={`${testID}-back`}
        accessibilityRole="button"
        accessibilityLabel="Volver"
        hitSlop={space[8]}
        onPress={onBack}
        style={styles.back}
      >
        <AppIcon name="chevron-left" size={26} color={brandSurface.text} />
      </Pressable>
    </View>
    <Text
      testID={`${testID}-title`}
      accessibilityRole="header"
      maxFontSizeMultiplier={textScale.display}
      style={styles.title}
    >
      {title}
    </Text>
    {children}
  </BrandBand>
);

export const FormBandNote = ({ testID, children }: { testID?: string; children: string }) => (
  <Text testID={testID} maxFontSizeMultiplier={textScale.body} style={styles.note}>
    {children}
  </Text>
);

const styles = StyleSheet.create({
  nav: { height: 44, flexDirection: 'row', alignItems: 'center' },
  back: { minWidth: 44, minHeight: 44, justifyContent: 'center' },
  title: {
    fontFamily: fonts.bold,
    fontSize: 30,
    letterSpacing: -0.6,
    color: brandSurface.text,
  },
  note: {
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 22,
    color: brandSurface.muted,
  },
});
