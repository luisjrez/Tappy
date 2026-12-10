import { type ReactNode, useContext } from 'react';
import { Image, type ImageSourcePropType, StyleSheet, Text, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { brandSurface, fonts, space, textScale } from '@/theme/tokens';

import { bandTop } from './band-top';
import { TappySymbol } from './tappy-symbol';

const penStatusBar = 50;
const penContentGap = space[12];
const decoSize = 200;
const decoLeft = 262;

export type BandDeco = { top: number; opacity: number; size?: number; left?: number };

export type BandArt = {
  source: ImageSourcePropType;
  top: number;
  left: number;
  width: number;
  height: number;
};

type BrandBandProps = {
  testID?: string;
  title?: string;
  accessory?: ReactNode;
  gap?: number;
  bottom?: number;
  deco?: BandDeco | null;
  underStatusBar?: boolean;
  statusGap?: number;
  art?: BandArt;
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
  statusGap = penContentGap,
  art,
  children,
}: BrandBandProps) => {
  const insets = useContext(SafeAreaInsetsContext);
  const penTop = penStatusBar + statusGap;
  const contentTop = underStatusBar ? bandTop(insets?.top ?? 0) + statusGap : space[12];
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
      {deco === null ? null : (
        <View
          testID={testID === undefined ? undefined : `${testID}-deco`}
          style={[
            styles.deco,
            {
              top: deco.top - penTop + contentTop,
              left: deco.left ?? decoLeft,
              width: deco.size ?? decoSize,
              height: deco.size ?? decoSize,
              opacity: deco.opacity,
            },
          ]}
        >
          <TappySymbol size={deco.size ?? decoSize} color={brandSurface.text} />
        </View>
      )}
      {art === undefined ? null : (
        <Image
          testID={testID === undefined ? undefined : `${testID}-art`}
          source={art.source}
          style={[
            styles.art,
            {
              top: art.top - penTop + contentTop,
              left: art.left,
              width: art.width,
              height: art.height,
            },
          ]}
        />
      )}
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
  deco: { position: 'absolute' },
  art: { position: 'absolute' },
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
