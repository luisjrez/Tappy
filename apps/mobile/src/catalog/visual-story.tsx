import { ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { findCatalogEntry } from './registry';

export const VisualStory = ({ id }: { id: string }) => {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const entry = findCatalogEntry(id);
  return (
    <ScrollView
      testID={entry ? `visual-story-${entry.id}` : 'visual-story-missing'}
      showsVerticalScrollIndicator={false}
      style={{ backgroundColor: colors.canvas }}
      contentContainerStyle={[styles.frame, { paddingTop: space[24] + insets.top }]}
    >
      {entry ? <entry.Story /> : <Text>{`Story no encontrada: ${id}`}</Text>}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  frame: { padding: space[24], gap: space[16] },
});
