import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

const FramedStory = ({ children }: { children: ReactNode }) => {
  const colors = useColors();
  return <View style={[styles.frame, { backgroundColor: colors.canvas }]}>{children}</View>;
};

export const StoryFrame = (Story: () => ReactNode) => (
  <FramedStory>
    <Story />
  </FramedStory>
);

const styles = StyleSheet.create({
  frame: { flex: 1, padding: space[24], gap: space[16] },
});
