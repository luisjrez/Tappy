import { Stack, useLocalSearchParams } from 'expo-router';

import { CatalogGate } from '@/catalog/catalog-gate';
import { VisualStory } from '@/catalog/visual-story';
import { appEnvironment, isCatalogEnabled } from '@/config/runtime';

export default function CatalogStory() {
  const { story } = useLocalSearchParams();
  const id = typeof story === 'string' ? story : '';
  const renderStory = () => <VisualStory id={id} />;
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <CatalogGate enabled={isCatalogEnabled(appEnvironment())} Catalog={renderStory} />
    </>
  );
}
