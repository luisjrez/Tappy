import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { isRecord } from '@/lib/guards';
import { space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

export const isFullScreen = (parameters: unknown): boolean =>
  isRecord(parameters) && parameters.layout === 'fullscreen';

const FramedStory = ({ children }: { children: ReactNode }) => {
  const colors = useColors();
  return <View style={[styles.frame, { backgroundColor: colors.canvas }]}>{children}</View>;
};

const FullScreenStory = ({ children }: { children: ReactNode }) => {
  const colors = useColors();
  return <View style={[styles.fullScreen, { backgroundColor: colors.canvas }]}>{children}</View>;
};

export const StoryFrame = (Story: () => ReactNode, context: { parameters: unknown }) => {
  const Frame = isFullScreen(context.parameters) ? FullScreenStory : FramedStory;
  return (
    <Frame>
      <Story />
    </Frame>
  );
};

const styles = StyleSheet.create({
  frame: { flex: 1, padding: space[24], gap: space[16] },
  fullScreen: { flex: 1 },
});
