import { type ReactNode, useContext } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { brandSurface, fonts, space, textScale } from '@/theme/tokens';

import { TappySymbol } from './tappy-symbol';

const penStatusBar = 50;
const penContentTop = penStatusBar + space[12];
const decoSize = 200;
const decoLeft = 262;

export type BandDeco = { top: number; opacity: number };

type BrandBandProps = {
  testID?: string;
  title?: string;
  accessory?: ReactNode;
  gap?: number;
  bottom?: number;
  deco?: BandDeco;
  underStatusBar?: boolean;
  children?: ReactNode;
};

const defaultDeco: BandDeco = { top: 110, opacity: 0.1 };

export const BrandBand = ({
  testID,
  title,
  accessory,
  gap = space[12],
  bottom = space[24],
  deco = defaultDeco,
  underStatusBar = false,
  children,
}: BrandBandProps) => {
  const insets = useContext(SafeAreaInsetsContext);
  const contentTop = underStatusBar ? Math.max(insets?.top ?? 0, penContentTop) : space[12];
  return (
    <View
      testID={testID}
      style={[
        styles.band,
        {
          backgroundColor: brandSurface.background,
          paddingTop: contentTop,
          paddingBottom: bottom,
          gap,
        },
      ]}
    >
      <View
        testID={testID === undefined ? undefined : `${testID}-deco`}
        style={[styles.deco, { top: deco.top - penContentTop + contentTop, opacity: deco.opacity }]}
      >
        <TappySymbol size={decoSize} color={brandSurface.text} />
      </View>
      {title === undefined ? null : (
        <View style={styles.titleRow}>
          <Text
            testID="screen-title"
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={textScale.display}
            style={styles.title}
          >
            {title}
          </Text>
          {accessory}
        </View>
      )}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  band: { overflow: 'hidden', paddingHorizontal: space[24] },
  deco: { position: 'absolute', left: decoLeft, width: decoSize, height: decoSize },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[12],
  },
  title: {
    flexShrink: 1,
    fontFamily: fonts.bold,
    fontSize: 32,
    letterSpacing: -0.8,
    color: brandSurface.text,
  },
});
