import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { brandSurface, fonts, space, textScale } from '@/theme/tokens';

import { AppIcon } from './app-icon';
import { BrandBand } from './brand-band';

type FormBandProps = {
  testID: string;
  title: string;
  onBack: () => void;
  backLabel?: string;
  titleSpacing?: number;
  children?: ReactNode;
};

const formDeco = { top: 80, opacity: 0.1 };

type BandBackProps = { testID: string; label?: string; target?: string; onPress: () => void };

export const BandBack = ({ testID, label, target = label, onPress }: BandBackProps) => (
  <View style={styles.nav}>
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={target === undefined ? 'Volver' : `Volver a ${target}`}
      hitSlop={space[8]}
      onPress={onPress}
      style={styles.back}
    >
      <AppIcon name="chevron-left" size={26} color={brandSurface.text} />
      {label === undefined ? null : (
        <Text maxFontSizeMultiplier={textScale.body} style={styles.backLabel}>
          {label}
        </Text>
      )}
    </Pressable>
  </View>
);

export const FormBand = ({
  testID,
  title,
  onBack,
  backLabel,
  titleSpacing = -0.6,
  children,
}: FormBandProps) => (
  <BrandBand testID={`${testID}-band`} underStatusBar statusGap={0} deco={formDeco}>
    <BandBack testID={`${testID}-back`} label={backLabel} onPress={onBack} />
    <Text
      testID={`${testID}-title`}
      accessibilityRole="header"
      maxFontSizeMultiplier={textScale.display}
      style={[styles.title, { letterSpacing: titleSpacing }]}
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
  back: {
    minWidth: 44,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
  },
  backLabel: { fontFamily: fonts.regular, fontSize: 17, color: brandSurface.text },
  title: { fontFamily: fonts.bold, fontSize: 30, color: brandSurface.text },
  note: {
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 22,
    color: brandSurface.muted,
  },
});
